import mongoose, { Schema, Document } from 'mongoose';

export interface IAWSCarbonFootprint extends Document {
  user_id: string;
  usage_account_id: string;
  total_mbm_emissions_value: number;
  total_mbm_emissions_unit: string;
  total_lbm_emissions_value: number;
  total_lbm_emissions_unit: string;
  product_code: string;
  location: string;
  usage_month: Date;
  model_version?: string;
  file_name: string;
  updated_at: Date;
}

const AWSCarbonFootprintSchema = new Schema<IAWSCarbonFootprint>({
  user_id: { type: String, required: true, index: true },
  usage_account_id: { type: String, required: true },
  total_mbm_emissions_value: { type: Number, required: true },
  total_mbm_emissions_unit: { type: String, default: 'mtCO2e' },
  total_lbm_emissions_value: { type: Number, required: true },
  total_lbm_emissions_unit: { type: String, default: 'mtCO2e' },
  product_code: { type: String, required: true },
  location: { type: String, required: true },
  usage_month: { type: Date, required: true },
  model_version: { type: String },
  file_name: { type: String },
  updated_at: { type: Date, default: Date.now },
});

AWSCarbonFootprintSchema.index({ user_id: 1, usage_account_id: 1, product_code: 1, location: 1, usage_month: 1 }, { unique: true });

export interface IAWSUploadHistory extends Document {
  user_id: string;
  file_name: string;
  file_size: number;
  status: string;
  records_processed: number;
  records_failed: number;
  error_message?: string;
  uploaded_at: Date;
  processing_completed_at?: Date;
}

const AWSUploadHistorySchema = new Schema<IAWSUploadHistory>({
  user_id: { type: String, required: true, index: true },
  file_name: { type: String, required: true },
  file_size: { type: Number, required: true },
  status: { type: String, required: true },
  records_processed: { type: Number, default: 0 },
  records_failed: { type: Number, default: 0 },
  error_message: { type: String },
  uploaded_at: { type: Date, default: Date.now },
  processing_completed_at: { type: Date }
});

export interface IAWSCarbonRecommendation extends Document {
  user_id: string;
  category: string;
  priority: string;
  title: string;
  description: string;
  potential_co2_reduction: number;
  action_items: any;
  related_service?: string;
  related_region?: string;
  status: string;
  generated_at: Date;
}

const AWSCarbonRecommendationSchema = new Schema<IAWSCarbonRecommendation>({
  user_id: { type: String, required: true, index: true },
  category: { type: String, required: true },
  priority: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  potential_co2_reduction: { type: Number, required: true },
  action_items: { type: Schema.Types.Mixed },
  related_service: { type: String },
  related_region: { type: String },
  status: { type: String, default: 'active' },
  generated_at: { type: Date, default: Date.now }
});

export const AWSCarbonFootprint = mongoose.models.AWSCarbonFootprint || mongoose.model<IAWSCarbonFootprint>('AWSCarbonFootprint', AWSCarbonFootprintSchema);
export const AWSUploadHistory = mongoose.models.AWSUploadHistory || mongoose.model<IAWSUploadHistory>('AWSUploadHistory', AWSUploadHistorySchema);
export const AWSCarbonRecommendation = mongoose.models.AWSCarbonRecommendation || mongoose.model<IAWSCarbonRecommendation>('AWSCarbonRecommendation', AWSCarbonRecommendationSchema);
