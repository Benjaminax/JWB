import mongoose, { Document, Schema } from 'mongoose';
import type { MobileRuntimeEvaluation } from './Evaluation.js';

export interface IMobileArtifact extends Document {
  userId: string;
  originalName: string;
  platform: 'android' | 'ios';
  sha256: string;
  sizeBytes: number;
  runtimeTest: MobileRuntimeEvaluation;
  createdAt: Date;
  updatedAt: Date;
}

const mobileRuntimeTestSchema = new Schema<MobileRuntimeEvaluation>({
  platform: { type: String, enum: ['android', 'ios'], required: true },
  artifact: { type: String, required: true },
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

const mobileArtifactSchema = new Schema<IMobileArtifact>({
  userId: { type: String, required: true, index: true },
  originalName: { type: String, required: true, maxlength: 200 },
  platform: { type: String, enum: ['android', 'ios'], required: true },
  sha256: { type: String, required: true },
  sizeBytes: { type: Number, required: true },
  runtimeTest: { type: mobileRuntimeTestSchema, required: true },
}, { timestamps: true });

export const MobileArtifact = mongoose.model<IMobileArtifact>('MobileArtifact', mobileArtifactSchema);