import mongoose, { Document, Model, Schema } from 'mongoose';

export interface ILLMPrompt {
  user_id: string; // From token payload
  project_id?: string;
  model_name: string;
  llm: string;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  co2_grams: number;
  co2_calculated: boolean;
  energy_kwh: number;
  water_liters: number;
  system_prompt?: string;
  is_cached?: boolean;
  cloud_provider?: string;
  cloud_region?: string;
  grid_zone?: string;
  carbon_intensity_g_per_kwh?: number;
  input_raw?: number;
  captured_at: Date;
}

const LLMPromptSchema = new Schema<ILLMPrompt>({
  user_id: { type: String, required: true, index: true },
  project_id: { type: String, index: true },
  model_name: { type: String, required: true },
  llm: { type: String, required: true },
  input_tokens: { type: Number, default: 0 },
  output_tokens: { type: Number, default: 0 },
  total_tokens: { type: Number, default: 0 },
  co2_grams: { type: Number, default: 0 },
  co2_calculated: { type: Boolean, default: false },
  energy_kwh: { type: Number, default: 0 },
  water_liters: { type: Number, default: 0 },
  system_prompt: { type: String },
  is_cached: { type: Boolean, default: false },
  cloud_provider: { type: String },
  cloud_region: { type: String },
  grid_zone: { type: String },
  carbon_intensity_g_per_kwh: { type: Number },
  input_raw: { type: Number },
  captured_at: { type: Date, default: Date.now }, // Also acts as partition key conceptually
});

export const LLMPrompt: Model<ILLMPrompt> = mongoose.models.LLMPrompt || mongoose.model<ILLMPrompt>('LLMPrompt', LLMPromptSchema);
