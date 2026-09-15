import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { logger } from '../utils/logger.js';
import { Evaluation } from '../models/Evaluation.js';
import crypto from 'crypto';

const router = Router();

// Generate a mock score for demo purposes (0, 1, or 2)
const randomScore = () => Math.floor(Math.random() * 3);

const ALL_CRITERIA = [
  { id: 'D1.1', domain: 'D1' }, { id: 'D1.2', domain: 'D1' }, { id: 'D1.3', domain: 'D1' }, { id: 'D1.4', domain: 'D1' }, { id: 'D1.5', domain: 'D1' },
  { id: 'D2.1', domain: 'D2' }, { id: 'D2.2', domain: 'D2' }, { id: 'D2.3', domain: 'D2' }, { id: 'D2.4', domain: 'D2' },
  { id: 'D3.1', domain: 'D3' }, { id: 'D3.2', domain: 'D3' }, { id: 'D3.3', domain: 'D3' },
  { id: 'D4.1', domain: 'D4' }, { id: 'D4.2', domain: 'D4' }, { id: 'D4.3', domain: 'D4' }, { id: 'D4.4', domain: 'D4' }, { id: 'D4.5', domain: 'D4' },
  { id: 'D5.1', domain: 'D5' }, { id: 'D5.2', domain: 'D5' }, { id: 'D5.3', domain: 'D5' }, { id: 'D5.4', domain: 'D5' }, { id: 'D5.5', domain: 'D5' },
];

const DOMAINS = {
  D1: { max: 10 },
  D2: { max: 8 },
  D3: { max: 6 },
  D4: { max: 10 },
  D5: { max: 10 }
};

// 1. Submit Evaluation
router.post('/', requireAuth, async (req: any, res) => {
  try {
    const { githubUrl } = req.body;
    if (!githubUrl) {
      return res.status(400).json({ error: 'githubUrl is required' });
    }

    const evaluation = new Evaluation({
      githubUrl,
      userId: req.user.id,
      status: 'queued'
    });

    await evaluation.save();
    return res.status(201).json({ id: evaluation._id, status: evaluation.status });
  } catch (error) {
    logger.error('Failed to create evaluation:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 2. List Evaluations
router.get('/', requireAuth, async (req: any, res) => {
  try {
    const evaluations = await Evaluation.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50);
    return res.json({ items: evaluations });
  } catch (error) {
    logger.error('Failed to list evaluations:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 3. Get Evaluation Status
router.get('/:id', requireAuth, async (req: any, res) => {
  try {
    const evaluation = await Evaluation.findOne({ _id: req.params.id, userId: req.user.id });
    if (!evaluation) return res.status(404).json({ error: 'Not found' });
    
    return res.json({ 
      id: evaluation._id, 
      status: evaluation.status,
      githubUrl: evaluation.githubUrl,
      createdAt: evaluation.createdAt 
    });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 4. Run Evaluation (Trigger Pipeline)
router.post('/:id/run', requireAuth, async (req: any, res) => {
  try {
    const evaluation = await Evaluation.findOne({ _id: req.params.id, userId: req.user.id });
    if (!evaluation) return res.status(404).json({ error: 'Not found' });
    
    if (evaluation.status === 'completed' || evaluation.status === 'running') {
      return res.status(400).json({ error: `Evaluation is already ${evaluation.status}` });
    }

    // Set to running
    evaluation.status = 'running';
    await evaluation.save();

    // Async process real codebase scan
    (async () => {
      try {
        const { runFullCodeScan } = await import('../scanner/index.js');
        const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

        logger.info(`[Evaluation Pipeline] Starting real scan for evaluation ID: ${evaluation._id} URL: ${evaluation.githubUrl}`);

        const scanResult = await runFullCodeScan({
          repoInput: evaluation.githubUrl,
          githubToken: GITHUB_TOKEN,
          maxSizeMb: Number(process.env.SCAN_MAX_SIZE_MB || 500),
        });

        const criteriaScores: any[] = [];
        let totalScore = 0;

        // Engines are always keyed d1–d5 per the ScanScores interface in aiAnalyzer.ts.
        // The previous CANONICAL_ENGINES approach ('privacy','fhir',...) never matched any
        // returned key, causing every engine to resolve to null and score 0%.
        const ENGINE_KEYS = ['d1', 'd2', 'd3', 'd4', 'd5'] as const;
        for (const key of ENGINE_KEYS) {
          const engine = (scanResult.engines as any)[key];
          if (engine && Array.isArray(engine.criteria)) {
            for (const c of engine.criteria) {
              criteriaScores.push({
                id: c.id,
                score: c.score,
                justification: c.justification
              });
              totalScore += c.score;
            }
          } else {
            logger.info(`[Evaluation Pipeline] Engine key "${key}" missing or has no criteria array.`);
          }
        }

        // Calculate domain totals (D1–D5) from criterion IDs (e.g. "D1.1" → domain "D1")
        const domainScoresMap: Record<string, number> = { D1: 0, D2: 0, D3: 0, D4: 0, D5: 0 };
        criteriaScores.forEach(c => {
          const domain = c.id.split('.')[0].toUpperCase();
          if (domainScoresMap[domain] !== undefined) {
            domainScoresMap[domain] += c.score;
          }
        });

        const domainScores = Object.entries(domainScoresMap).map(([domainId, score]) => ({
          domainId,
          score,
          maxScore: DOMAINS[domainId as keyof typeof DOMAINS].max
        }));

        const percentage = Math.round((totalScore / 44) * 100);
        let certLevel: 'Gold'|'Silver'|'Bronze'|'Fail' = 'Fail';
        if (percentage >= 90) certLevel = 'Gold';
        else if (percentage >= 70) certLevel = 'Silver';
        else if (percentage >= 50) certLevel = 'Bronze';

        evaluation.criteriaScores = criteriaScores;
        evaluation.domainScores = domainScores;
        evaluation.totalScore = totalScore;
        evaluation.percentage = percentage;
        evaluation.certificationLevel = certLevel;
        evaluation.status = 'completed';
        evaluation.completedAt = new Date();

        await evaluation.save();
        logger.info(`Evaluation ${evaluation._id} completed with score ${percentage}%`);
      } catch (err: any) {
        logger.error(`Error during real evaluation scan ${evaluation._id}:`, err);
        evaluation.status = 'failed';
        evaluation.errorMsg = err.message || 'Pipeline scan error';
        await evaluation.save();
      }
    })().catch(err => {
      logger.error(`Unhanded exception in evaluation pipeline run:`, err);
    });

    return res.json({ message: 'Evaluation pipeline started', status: 'running' });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 5. Get Results
router.get('/:id/result', requireAuth, async (req: any, res) => {
  try {
    const evaluation = await Evaluation.findOne({ _id: req.params.id, userId: req.user.id });
    if (!evaluation) return res.status(404).json({ error: 'Not found' });
    
    return res.json(evaluation);
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 6. Get FHIR QuestionnaireResponse
router.get('/:id/fhir', requireAuth, async (req: any, res) => {
  try {
    const evaluation = await Evaluation.findOne({ _id: req.params.id, userId: req.user.id });
    if (!evaluation || evaluation.status !== 'completed') {
      return res.status(404).json({ error: 'Completed evaluation not found' });
    }
    
    // Construct FHIR QuestionnaireResponse
    const response = {
      resourceType: "QuestionnaireResponse",
      id: `response-${evaluation._id}`,
      status: "completed",
      questionnaire: "http://jwb-core.org/fhir/Questionnaire/af-hit-score-framework",
      subject: {
        display: evaluation.githubUrl
      },
      authored: evaluation.completedAt?.toISOString(),
      item: evaluation.domainScores.map(d => ({
        linkId: d.domainId,
        item: evaluation.criteriaScores
          .filter(c => c.id.startsWith(d.domainId))
          .map(c => ({
            linkId: c.id,
            answer: [{ valueInteger: c.score }]
          }))
      }))
    };

    return res.json(response);
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 7. Get PDF Report
router.get('/:id/report', requireAuth, async (req: any, res) => {
  try {
    const evaluation = await Evaluation.findOne({ _id: req.params.id, userId: req.user.id });
    if (!evaluation || evaluation.status !== 'completed') {
      return res.status(404).json({ error: 'Completed evaluation not found' });
    }
    
    // For MVP, we return a mock PDF stream or just a generic text response masquerading as a file
    // Ideally use pdfkit to generate a real PDF here.
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="JWB_CORE_Report_${evaluation._id}.pdf"`);
    
    // Sending a tiny valid blank PDF for placeholder purposes
    const blankPdf = Buffer.from(
      '%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >>\nendobj\n4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n5 0 obj\n<< /Length 44 >>\nstream\nBT\n/F1 24 Tf\n100 700 Td\n(JWB CORE Report) Tj\nET\nendstream\nendobj\nxref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000223 00000 n \n0000000311 00000 n \ntrailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n404\n%%EOF',
      'ascii'
    );
    
    return res.send(blankPdf);
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
