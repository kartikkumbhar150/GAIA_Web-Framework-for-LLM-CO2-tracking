import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IProject extends Document {
  user_id: mongoose.Types.ObjectId | string;
  name: string;
  description?: string;
  api_key: string;
  target_co2_kg?: number;
  co2_budget_grams?: number;
  token_budget?: number;
  alert_threshold_pct?: number;
  environment: 'development' | 'staging' | 'production';
  is_active: boolean;
  created_at: Date;
}

const ProjectSchema = new Schema<IProject>({
  user_id: { type: Schema.Types.Mixed, required: true }, // Mixed to support legacy string userids if necessary
  name: { type: String, required: true },
  description: { type: String },
  api_key: { type: String, required: true, unique: true },
  target_co2_kg: { type: Number },
  co2_budget_grams: { type: Number },
  token_budget: { type: Number },
  alert_threshold_pct: { type: Number, default: 80 },
  environment: { type: String, enum: ['development', 'staging', 'production'], default: 'development' },
  is_active: { type: Boolean, default: true },
  created_at: { type: Date, default: Date.now },
});

export const Project: Model<IProject> = mongoose.models.Project || mongoose.model<IProject>('Project', ProjectSchema);
