import { Router } from 'express';
import { requireAuth, requireAssessorOrAdmin } from '../middleware/auth.js';
import { logger } from '../utils/logger.js';
import { Evaluation } from '../models/Evaluation.js';
import AssessmentReview, { CriterionReviewItem } from '../models/AssessmentReview.js';
import User from '../models/User.js';

const router = Router();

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

    // Process criteria and calculate agreement metrics
    let matchingCount = 0;
    let totalAssessorScore = 0;
    let totalAutomatedScore = 0;

    const processedReviews: CriterionReviewItem[] = criterionReviews.map((item: any) => {
      const autoScore = Number(item.automatedScore ?? 0);
      const assScore = Number(item.assessorScore ?? autoScore);
      const isAgreed = autoScore === assScore;
      if (isAgreed) matchingCount++;
      totalAssessorScore += assScore;
      totalAutomatedScore += autoScore;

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

    const totalCriteria = processedReviews.length || 1;
    const agreementRate = Math.round((matchingCount / totalCriteria) * 100);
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

    logger.info(`[AssessmentReview] Saved review for evaluation ${evaluation._id} by assessor ${req.user.id} (Agreement: ${agreementRate}%)`);
    return res.status(200).json({ ok: true, review });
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
 * 3. List all reviews for a given evaluation ID.
 */
router.get('/evaluation/:evaluationId', requireAuth, async (req: any, res: any) => {
  try {
    const { evaluationId } = req.params;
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
