import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  name: string;
  firstName?: string;
  lastName?: string;
  email: string;
  password_hash?: string;
  googleId?: string;
  githubId?: string;
  avatarUrl?: string;
  emailVerified: boolean;
  verificationToken?: string;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  refreshTokens?: string[];
  role: string;
  theme?: 'light' | 'dark' | 'system';
  createdAt: Date;
}

const UserSchema: Schema = new Schema({
  name: { type: String, required: true },
  firstName: { type: String, required: false },
  lastName: { type: String, required: false },
  email: { type: String, required: true, unique: true },
  password_hash: { type: String, required: false },
  googleId: { type: String, required: false, unique: true, sparse: true },
  githubId: { type: String, required: false, unique: true, sparse: true },
  avatarUrl: { type: String, required: false },
  emailVerified: { type: Boolean, default: false },
  verificationToken: { type: String, required: false },
  resetPasswordToken: { type: String, required: false },
  resetPasswordExpires: { type: Date, required: false },
  refreshTokens: [{ type: String }],
  role: { type: String, enum: ['user', 'admin', 'assessor'], default: 'user' },
  theme: { type: String, enum: ['light', 'dark', 'system'], default: 'light' },
  createdAt: { type: Date, default: Date.now }
});

// Database Indexes for performance (only for non-unique fields)
UserSchema.index({ emailVerified: 1 });
UserSchema.index({ createdAt: -1 });
UserSchema.index({ verificationToken: 1 });
UserSchema.index({ resetPasswordToken: 1 });

// Use ADMIN collection for admin users
export default mongoose.model<IUser>('User', UserSchema, 'ADMIN');
