import mongoose, { Document, Schema } from 'mongoose';

export interface CriterionReviewItem {
  criterionId: string; // e.g. 'D1.1'
  domain?: string;     // e.g. 'D1'
  automatedScore: number; // 0, 1, or 2
  assessorScore: number;  // 0, 1, or 2
  agreement: boolean;
  status: 'agreed' | 'adjusted' | 'flagged';
  notes?: string;
  evidenceNotes?: string;
}

export interface IAssessmentReview extends Document {
  evaluationId: mongoose.Types.ObjectId;
  assessorId: string;
  assessorName: string;
  assessorRole: string;
  organization: string;
  status: 'draft' | 'submitted' | 'verified';
  criterionReviews: CriterionReviewItem[];
  overallAutomatedScore: number;
  overallAssessorScore: number;
  agreementRate: number; // 0-100 percentage
  scoreDelta: number;    // assessorScore - automatedScore
  executiveSummary?: string;
  recommendations?: string;
  verifiedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CriterionReviewItemSchema = new Schema<CriterionReviewItem>({
  criterionId: { type: String, required: true },
  domain: { type: String },
  automatedScore: { type: Number, required: true, min: 0, max: 2 },
  assessorScore: { type: Number, required: true, min: 0, max: 2 },
  agreement: { type: Boolean, required: true, default: false },
  status: { type: String, enum: ['agreed', 'adjusted', 'flagged'], default: 'agreed' },
  notes: { type: String, default: '' },
  evidenceNotes: { type: String, default: '' },
}, { _id: false });

const AssessmentReviewSchema = new Schema<IAssessmentReview>({
  evaluationId: { type: Schema.Types.ObjectId, ref: 'Evaluation', required: true, index: true },
  assessorId: { type: String, required: true, index: true },
  assessorName: { type: String, required: true },
  assessorRole: { type: String, default: 'Independent Health IT Assessor' },
  organization: { type: String, default: 'Independent Assessment Board' },
  status: { type: String, enum: ['draft', 'submitted', 'verified'], default: 'submitted' },
  criterionReviews: { type: [CriterionReviewItemSchema], default: [] },
  overallAutomatedScore: { type: Number, required: true, default: 0 },
  overallAssessorScore: { type: Number, required: true, default: 0 },
  agreementRate: { type: Number, required: true, default: 100 },
  scoreDelta: { type: Number, required: true, default: 0 },
  executiveSummary: { type: String, default: '' },
  recommendations: { type: String, default: '' },
  verifiedAt: { type: Date },
}, {
  timestamps: true,
});

AssessmentReviewSchema.index({ evaluationId: 1, assessorId: 1 });
AssessmentReviewSchema.index({ createdAt: -1 });

export default mongoose.model<IAssessmentReview>('AssessmentReview', AssessmentReviewSchema);
