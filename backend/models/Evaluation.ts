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

export interface MobileRuntimeEvaluation {
  platform: 'android' | 'ios';
  artifact: string;
  status: 'not_configured' | 'no_artifact' | 'requires_xctest_bundle' | 'submitted' | 'running' | 'passed' | 'inconclusive' | 'failed';
  provider: string;
  matrixId?: string;
  resultStoragePath?: string;
  message: string;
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
  mobileRuntimeTests: MobileRuntimeEvaluation[];
  filesScanned?: number;
  totalIssues?: number;
  commitSha?: string;
  toolVersions?: {
    node?: string;
    babelParser?: string;
    bearer?: string;
    osv?: string;
  };
  scanTimestamp?: Date;
  fileIssues?: Array<{ path: string; line: number; message: string; severity: 'error' | 'warning'; engine: string; isAbsenceFinding?: boolean }>;
  restrictedFiles?: Array<{ relativePath: string; reason: string; details: string }>;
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

const mobileRuntimeEvaluationSchema = new Schema<MobileRuntimeEvaluation>({
  platform: { type: String, enum: ['android', 'ios'], required: true },
  artifact: { type: String, default: '' },
  status: {
    type: String,
    enum: ['not_configured', 'no_artifact', 'requires_xctest_bundle', 'submitted', 'running', 'passed', 'inconclusive', 'failed'],
    required: true,
  },
  provider: { type: String, required: true },
  matrixId: { type: String },
  resultStoragePath: { type: String },
  message: { type: String, required: true },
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
  mobileRuntimeTests: { type: [mobileRuntimeEvaluationSchema], default: [] },
  filesScanned: { type: Number, min: 0 },
  totalIssues: { type: Number, min: 0 },
  commitSha: { type: String },
  toolVersions: {
    type: new Schema({
      node: { type: String },
      babelParser: { type: String },
      bearer: { type: String },
      osv: { type: String },
    }, { _id: false }),
  },
  scanTimestamp: { type: Date },
  fileIssues: { type: [new Schema({
    path: { type: String, required: true },
    line: { type: Number, required: true },
    message: { type: String, required: true },
    severity: { type: String, enum: ['error', 'warning'], required: true },
    engine: { type: String, required: true },
    isAbsenceFinding: { type: Boolean, default: false },
  }, { _id: false })], default: [] },
  restrictedFiles: { type: [new Schema({
    relativePath: { type: String, required: true },
    reason: { type: String, required: true },
    details: { type: String, required: true },
  }, { _id: false })], default: [] },
  errorMsg: { type: String },
  completedAt: { type: Date }
}, {
  timestamps: true
});

export const Evaluation = mongoose.model<IEvaluation>('Evaluation', evaluationSchema);
