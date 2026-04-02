import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IExternalEmission extends Document {
  id?: string;
  user_id: string;
  project_id: string;
  source: string;
  framework: string;
  model_name?: string;
  co2_grams: number;
  energy_kwh: number;
  metadata?: any;
  captured_at: Date;
}

const ExternalEmissionSchema = new Schema<IExternalEmission>({
  user_id: { type: String, required: true, index: true },
  project_id: { type: String, required: true, index: true },
  source: { type: String, required: true },
  framework: { type: String, required: true },
  model_name: { type: String },
  co2_grams: { type: Number, default: 0 },
  energy_kwh: { type: Number, default: 0 },
  metadata: { type: Schema.Types.Mixed },
  captured_at: { type: Date, default: Date.now }
});

export const ExternalEmission: Model<IExternalEmission> = mongoose.models.ExternalEmission || mongoose.model<IExternalEmission>('ExternalEmission', ExternalEmissionSchema);
