import { Router } from 'express';
import { requireAuth, requireAssessorOrAdmin } from '../middleware/auth.js';
import { logger } from '../utils/logger.js';
import { Evaluation } from '../models/Evaluation.js';
import AssessmentReview, { CriterionReviewItem } from '../models/AssessmentReview.js';
import User from '../models/User.js';

const router = Router();

export interface AgreementMetrics {
  agreementRate: number;
  scoreDelta: number;
  cohensKappa: number;
  weightedKappaLinear: number;
  weightedKappaQuadratic: number;
  validCount: number;
}

/**
 * Compute percentage agreement, score delta, unweighted Cohen's kappa,
 * and linear/quadratic weighted kappa over 0/1/2 ordinal scores.
 * Pairs with missing (null/undefined/NaN/out-of-range) ratings are excluded.
 */
export function calculateAgreementMetrics(
  criterionReviews: Array<{ automatedScore?: number | null; assessorScore?: number | null }>
): AgreementMetrics {
  const valid = criterionReviews.filter((c) => {
    const a = c.automatedScore;
    const b = c.assessorScore;
    return (
      typeof a === 'number' && Number.isFinite(a) && a >= 0 && a <= 2 &&
      typeof b === 'number' && Number.isFinite(b) && b >= 0 && b <= 2
    );
  }) as Array<{ automatedScore: number; assessorScore: number }>;

  const n = valid.length;
  if (n === 0) {
    return {
      agreementRate: 0,
      scoreDelta: 0,
      cohensKappa: 0,
      weightedKappaLinear: 0,
      weightedKappaQuadratic: 0,
      validCount: 0,
    };
  }

  let matching = 0;
  let totalAuto = 0;
  let totalAssessor = 0;
  const countsA = [0, 0, 0];
  const countsB = [0, 0, 0];
  let poLinear = 0;
  let poQuad = 0;

  for (const c of valid) {
    const a = Math.round(c.automatedScore);
    const b = Math.round(c.assessorScore);
    if (a === b) matching++;
    totalAuto += a;
    totalAssessor += b;
    countsA[a]++;
    countsB[b]++;
    const diff = Math.abs(a - b);
    poLinear += 1 - diff / 2;
    poQuad += 1 - (diff * diff) / 4;
  }

  const po = matching / n;
  poLinear /= n;
  poQuad /= n;

  let pe = 0;
  let peLinear = 0;
  let peQuad = 0;
  const nSq = n * n;
  for (let i = 0; i <= 2; i++) {
    for (let j = 0; j <= 2; j++) {
      const pExpected = (countsA[i] * countsB[j]) / nSq;
      const diff = Math.abs(i - j);
      if (i === j) pe += pExpected;
      peLinear += pExpected * (1 - diff / 2);
      peQuad += pExpected * (1 - (diff * diff) / 4);
    }
  }

  const kappa = (obs: number, exp: number) => {
    const denom = 1 - exp;
    if (denom === 0) return obs === 1 ? 1 : 0;
    return Number(((obs - exp) / denom).toFixed(4));
  };

  return {
    agreementRate: Math.round((matching / n) * 100),
    scoreDelta: totalAssessor - totalAuto,
    cohensKappa: kappa(po, pe),
    weightedKappaLinear: kappa(poLinear, peLinear),
    weightedKappaQuadratic: kappa(poQuad, peQuad),
    validCount: n,
  };
}

/**
 * 1. Submit or update an independent assessment review for an evaluation.
 * Requires assessor or admin role.
 */
router.post('/:evaluationId', requireAuth, requireAssessorOrAdmin, async (req: any, res: any) => {
  try {
    const { evaluationId } = req.params;
    const {
      criterionReviews = [],
      organization,
      assessorRole,
      executiveSummary,
      recommendations,
      status = 'submitted',
    } = req.body;

    const evaluation = await Evaluation.findById(evaluationId);
    if (!evaluation) {
      return res.status(404).json({ error: 'EVALUATION_NOT_FOUND', message: 'Evaluation not found' });
    }

    const assessor = await User.findById(req.user.id);
    const assessorName = assessor?.name || req.user.name || 'Independent Assessor';

    // Process criteria (exclude missing assessor ratings from agreement metrics)
    const processedReviews: CriterionReviewItem[] = criterionReviews
      .filter((item: any) => item.assessorScore !== null && item.assessorScore !== undefined && Number.isFinite(Number(item.assessorScore)))
      .map((item: any) => {
        const autoScore = Number(item.automatedScore ?? 0);
        const assScore = Number(item.assessorScore);
        const isAgreed = autoScore === assScore;

        let critStatus: 'agreed' | 'adjusted' | 'flagged' = 'agreed';
        if (!isAgreed) {
          critStatus = item.status === 'flagged' ? 'flagged' : 'adjusted';
        }

        return {
          criterionId: String(item.criterionId),
          domain: item.domain || item.criterionId?.split('.')[0] || undefined,
          automatedScore: autoScore,
          assessorScore: assScore,
          agreement: isAgreed,
          status: critStatus,
          notes: item.notes || '',
          evidenceNotes: item.evidenceNotes || '',
        };
      });

    const metrics = calculateAgreementMetrics(processedReviews);
    const totalAssessorScore = processedReviews.reduce((sum, r) => sum + r.assessorScore, 0);
    const totalAutomatedScore = processedReviews.reduce((sum, r) => sum + r.automatedScore, 0);
    const agreementRate = metrics.agreementRate;
    const scoreDelta = totalAssessorScore - (evaluation.totalScore ?? totalAutomatedScore);

    let review = await AssessmentReview.findOne({
      evaluationId: evaluation._id,
      assessorId: req.user.id,
    });

    if (!review) {
      review = new AssessmentReview({
        evaluationId: evaluation._id,
        assessorId: req.user.id,
        assessorName,
        assessorRole: assessorRole || 'Independent Health IT Assessor',
        organization: organization || 'Independent Assessment Board',
        status,
        criterionReviews: processedReviews,
        overallAutomatedScore: evaluation.totalScore ?? totalAutomatedScore,
        overallAssessorScore: totalAssessorScore,
        agreementRate,
        scoreDelta,
        executiveSummary: executiveSummary || '',
        recommendations: recommendations || '',
        verifiedAt: status === 'verified' ? new Date() : undefined,
      });
    } else {
      review.assessorName = assessorName;
      if (assessorRole) review.assessorRole = assessorRole;
      if (organization) review.organization = organization;
      review.status = status;
      review.criterionReviews = processedReviews;
      review.overallAutomatedScore = evaluation.totalScore ?? totalAutomatedScore;
      review.overallAssessorScore = totalAssessorScore;
      review.agreementRate = agreementRate;
      review.scoreDelta = scoreDelta;
      if (executiveSummary !== undefined) review.executiveSummary = executiveSummary;
      if (recommendations !== undefined) review.recommendations = recommendations;
      if (status === 'verified') review.verifiedAt = new Date();
    }

    await review.save();

    logger.info(`[AssessmentReview] Saved review for evaluation ${evaluation._id} by assessor ${req.user.id} (Agreement: ${agreementRate}%, Weighted Kappa Linear: ${metrics.weightedKappaLinear})`);
    return res.status(200).json({ ok: true, review, agreementMetrics: metrics });
  } catch (error: any) {
    logger.logError(error, { context: 'Submit Assessment Review' });
    return res.status(500).json({ error: 'SERVER_ERROR', message: 'Failed to save assessment review' });
  }
});

/**
 * 2. Get aggregate inter-rater agreement statistics across all evaluations.
 * Useful for thesis benchmarks and audit reporting.
 */
router.get('/stats/agreement', requireAuth, async (_req: any, res: any) => {
  try {
    const reviews = await AssessmentReview.find({ status: { $ne: 'draft' } }).limit(500);

    if (reviews.length === 0) {
      return res.json({
        totalReviews: 0,
        meanAgreementRate: 100,
        averageScoreDelta: 0,
        disputedCriteria: [],
      });
    }

    const totalReviews = reviews.length;
    const totalAgreement = reviews.reduce((sum, r) => sum + (r.agreementRate || 0), 0);
    const meanAgreementRate = Math.round(totalAgreement / totalReviews);

    const totalDelta = reviews.reduce((sum, r) => sum + (r.scoreDelta || 0), 0);
    const averageScoreDelta = Number((totalDelta / totalReviews).toFixed(1));

    // Calculate dispute counts per criterion
    const disputeCounts: Record<string, { criterionId: string; adjustments: number; flags: number }> = {};
    for (const r of reviews) {
      for (const cr of r.criterionReviews) {
        if (!cr.agreement) {
          if (!disputeCounts[cr.criterionId]) {
            disputeCounts[cr.criterionId] = { criterionId: cr.criterionId, adjustments: 0, flags: 0 };
          }
          if (cr.status === 'flagged') disputeCounts[cr.criterionId].flags++;
          else disputeCounts[cr.criterionId].adjustments++;
        }
      }
    }

    const disputedCriteria = Object.values(disputeCounts).sort(
      (a, b) => (b.adjustments + b.flags) - (a.adjustments + a.flags)
    );

    return res.json({
      totalReviews,
      meanAgreementRate,
      averageScoreDelta,
      disputedCriteria,
    });
  } catch (error: any) {
    logger.logError(error, { context: 'Get Assessment Agreement Stats' });
    return res.status(500).json({ error: 'SERVER_ERROR', message: 'Failed to compute agreement statistics' });
  }
});

/**
 * 3. List reviews for a given evaluation ID.
 * Blinding rule: an assessor who has not yet submitted a non-draft review for this
 * evaluation only sees their own draft/empty list, never other assessors' reviews.
 */
router.get('/evaluation/:evaluationId', requireAuth, async (req: any, res: any) => {
  try {
    const { evaluationId } = req.params;
    const isAdmin = req.user?.role === 'admin';
    if (!isAdmin) {
      const ownSubmitted = await AssessmentReview.exists({
        evaluationId,
        assessorId: String(req.user.id),
        status: { $ne: 'draft' },
      });
      if (!ownSubmitted) {
        const ownReviews = await AssessmentReview.find({
          evaluationId,
          assessorId: String(req.user.id),
        }).sort({ createdAt: -1 });
        return res.json({ reviews: ownReviews });
      }
    }
    const reviews = await AssessmentReview.find({ evaluationId }).sort({ createdAt: -1 });
    return res.json({ reviews });
  } catch (error: any) {
    logger.logError(error, { context: 'Get Evaluation Reviews' });
    return res.status(500).json({ error: 'SERVER_ERROR', message: 'Failed to retrieve reviews' });
  }
});

/**
 * 4. List reviews with pagination.
 */
router.get('/', requireAuth, async (req: any, res: any) => {
  try {
    const limit = Math.min(Number(req.query.limit || 20), 100);
    const page = Math.max(Number(req.query.page || 1), 1);
    const skip = (page - 1) * limit;

    const query: any = {};
    if (req.user.role !== 'admin') {
      // Non-admins see their own reviews or submitted reviews
      query.$or = [{ assessorId: req.user.id }, { status: 'submitted' }, { status: 'verified' }];
    }

    const [reviews, total] = await Promise.all([
      AssessmentReview.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
      AssessmentReview.countDocuments(query),
    ]);

    return res.json({ reviews, total, page, limit });
  } catch (error: any) {
    logger.logError(error, { context: 'List Assessment Reviews' });
    return res.status(500).json({ error: 'SERVER_ERROR', message: 'Failed to list reviews' });
  }
});

/**
 * 5. Get a single review by its ID.
 */
router.get('/:id', requireAuth, async (req: any, res: any) => {
  try {
    const review = await AssessmentReview.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ error: 'REVIEW_NOT_FOUND', message: 'Assessment review not found' });
    }
    return res.json({ review });
  } catch (error: any) {
    logger.logError(error, { context: 'Get Single Review' });
    return res.status(500).json({ error: 'SERVER_ERROR', message: 'Failed to retrieve review' });
  }
});

export default router;
