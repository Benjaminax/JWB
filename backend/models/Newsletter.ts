import mongoose, { Document, Schema } from 'mongoose';

export interface INewsletter extends Document {
  email: string;
  name?: string;
  subscribed: boolean;
  subscribedAt?: Date;
  unsubscribedAt?: Date;
  createdAt: Date;
}

const NewsletterSchema: Schema = new Schema({
  email: { type: String, required: true, unique: true },
  name: { type: String, required: false },
  subscribed: { type: Boolean, default: true },
  subscribedAt: { type: Date, required: false },
  unsubscribedAt: { type: Date, required: false },
  createdAt: { type: Date, default: Date.now }
});

// Database Indexes for performance (only for non-unique fields)
NewsletterSchema.index({ subscribed: 1 });
NewsletterSchema.index({ subscribedAt: -1 });
NewsletterSchema.index({ createdAt: -1 });

export default mongoose.model<INewsletter>('Newsletter', NewsletterSchema, 'NEWSLETTER');
