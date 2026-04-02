import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IAWSMetric extends Document {
  user_id: string; // User who uploaded or imported
  accountId: string;
  service: string;
  region: string;
  month: Date;
  co2_grams: number;
  locationBEM_grams?: number;
  marketBEM_grams?: number;
  createdAt: Date;
}

const AWSMetricSchema = new Schema<IAWSMetric>({
  user_id: { type: String, required: true, index: true },
  accountId: { type: String },
  service: { type: String, index: true },
  region: { type: String, index: true },
  month: { type: Date, required: true, index: true },
  co2_grams: { type: Number, default: 0 },
  locationBEM_grams: { type: Number },
  marketBEM_grams: { type: Number },
  createdAt: { type: Date, default: Date.now },
});

export const AWSMetric: Model<IAWSMetric> = mongoose.models.AWSMetric || mongoose.model<IAWSMetric>('AWSMetric', AWSMetricSchema);
