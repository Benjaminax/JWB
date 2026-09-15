import mongoose, { Schema, Document } from 'mongoose';

export interface CriteriaScore {
  id: string; // e.g., 'D1.1'
  score: number; // 0, 1, or 2
  justification?: string;
}

export interface DomainScore {
  domainId: string; // e.g., 'D1'
  score: number;
  maxScore: number;
}

export interface IEvaluation extends Document {
  githubUrl: string;
  userId: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  criteriaScores: CriteriaScore[];
  domainScores: DomainScore[];
  totalScore: number; // Raw score out of 44
  percentage: number; // 0-100
  certificationLevel: 'Gold' | 'Silver' | 'Bronze' | 'Fail' | null;
  errorMsg?: string;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
}

const criteriaScoreSchema = new Schema<CriteriaScore>({
  id: { type: String, required: true },
  score: { type: Number, required: true, min: 0, max: 2 },
  justification: { type: String }
}, { _id: false });

const domainScoreSchema = new Schema<DomainScore>({
  domainId: { type: String, required: true },
  score: { type: Number, required: true },
  maxScore: { type: Number, required: true }
}, { _id: false });

const evaluationSchema = new Schema<IEvaluation>({
  githubUrl: { type: String, required: true },
  userId: { type: String, required: true },
  status: { 
    type: String, 
    enum: ['queued', 'running', 'completed', 'failed'], 
    default: 'queued' 
  },
  criteriaScores: { type: [criteriaScoreSchema], default: [] },
  domainScores: { type: [domainScoreSchema], default: [] },
  totalScore: { type: Number, default: 0 },
  percentage: { type: Number, default: 0 },
  certificationLevel: { 
    type: String, 
    enum: ['Gold', 'Silver', 'Bronze', 'Fail', null],
    default: null
  },
  errorMsg: { type: String },
  completedAt: { type: Date }
}, {
  timestamps: true
});

export const Evaluation = mongoose.model<IEvaluation>('Evaluation', evaluationSchema);
