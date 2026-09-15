import mongoose, { Document, Schema } from 'mongoose';

export interface IContent extends Document {
  section: string;
  key: string;
  value: any;
  type: 'string' | 'object' | 'array' | 'boolean' | 'number';
  updatedAt: Date;
  createdAt: Date;
}

const ContentSchema: Schema = new Schema({
  section: { type: String, required: true, index: true },
  key: { type: String, required: true, index: true },
  value: { type: Schema.Types.Mixed, required: true },
  type: { type: String, enum: ['string', 'object', 'array', 'boolean', 'number'], required: true },
  updatedAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
});

// Compound index for section + key
ContentSchema.index({ section: 1, key: 1 }, { unique: true });

export default mongoose.model<IContent>('Content', ContentSchema, 'CONTENT');
