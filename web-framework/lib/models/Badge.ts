import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IBadge extends Document {
  user_id: string;
  badge_type: string;
  title: string;
  description: string;
  icon: string;
  earned_at: Date;
}

const BadgeSchema = new Schema<IBadge>({
  user_id: { type: String, required: true, index: true },
  badge_type: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String },
  icon: { type: String },
  earned_at: { type: Date, default: Date.now },
});

BadgeSchema.index({ user_id: 1, badge_type: 1 }, { unique: true });

export const Badge: Model<IBadge> = mongoose.models.Badge || mongoose.model<IBadge>('Badge', BadgeSchema);
