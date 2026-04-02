import { NextRequest, NextResponse } from 'next/server';
import { parse } from 'csv-parse/sync';
import jwt from 'jsonwebtoken';
import connectDB from '@/lib/mongoose';
import { AWSCarbonFootprint, AWSUploadHistory, AWSCarbonRecommendation } from '@/lib/models/AWSMetrics';

interface JWTPayload {
  userId: string;
  email: string;
}

interface AWSCarbonRecord {
  usage_account_id: string;
  total_mbm_emissions_value: number;
  total_mbm_emissions_unit: string;
  total_lbm_emissions_value: number;
  total_lbm_emissions_unit: string;
  product_code: string;
  location: string;
  usage_month: string;
  model_version?: string;
}

// Helper function to verify JWT and extract user ID
function getUserFromToken(request: NextRequest): string | null {
  try {
    const token = request.cookies.get('token')?.value;
    if (!token) {
      return null;
    }

    const secret = process.env.JWT_SECRET || 'your-secret-key';
    const decoded = jwt.verify(token, secret) as JWTPayload;
    return decoded.userId;
  } catch (error) {
    console.error('JWT verification failed:', error);
    return null;
  }
}

// Validate CSV record
function validateRecord(record: any): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!record.usage_account_id) errors.push('Missing usage_account_id');
  if (record.total_mbm_emissions_value === undefined || record.total_mbm_emissions_value === '') {
    errors.push('Missing total_mbm_emissions_value');
  }
  if (record.total_lbm_emissions_value === undefined || record.total_lbm_emissions_value === '') {
    errors.push('Missing total_lbm_emissions_value');
  }
  if (!record.product_code) errors.push('Missing product_code');
  if (!record.location) errors.push('Missing location');
  if (!record.usage_month) errors.push('Missing usage_month');

  return { valid: errors.length === 0, errors };
}

// Parse usage_month to date
function parseUsageMonth(usageMonth: string): Date | null {
  try {
    // Format: YYYY-MM or YYYY-MM-DD
    const parts = usageMonth.split('-');
    if (parts.length >= 2) {
      const year = parseInt(parts[0]);
      const month = parseInt(parts[1]) - 1; // JavaScript months are 0-indexed
      return new Date(year, month, 1);
    }
    return null;
  } catch (error) {
    return null;
  }
}

// Generate AI-powered recommendations
async function generateRecommendations(
  userId: string,
  carbonData: AWSCarbonRecord[]
): Promise<void> {
  const serviceEmissions = new Map<string, number>();
  const regionEmissions = new Map<string, number>();
  let totalEmissions = 0;

  carbonData.forEach(record => {
    const emissions = record.total_mbm_emissions_value;
    totalEmissions += emissions;

    const currentService = serviceEmissions.get(record.product_code) || 0;
    serviceEmissions.set(record.product_code, currentService + emissions);

    const currentRegion = regionEmissions.get(record.location) || 0;
    regionEmissions.set(record.location, currentRegion + emissions);
  });

  const recommendations: any[] = [];

  const sortedServices = Array.from(serviceEmissions.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  sortedServices.forEach(([service, emissions]) => {
    const percentage = (emissions / totalEmissions) * 100;
    if (percentage > 20) {
      recommendations.push({
        user_id: userId,
        category: 'service_optimization',
        priority: 'high',
        title: `Optimize ${service} Usage`,
        description: `${service} accounts for ${percentage.toFixed(1)}% of your carbon footprint. Consider optimizing resource usage, implementing auto-scaling, or right-sizing instances.`,
        potential_co2_reduction: emissions * 0.3,
        action_items: [
          'Review instance types and sizes',
          'Implement auto-scaling policies',
          'Schedule non-critical workloads during off-peak hours',
          'Consider reserved instances for predictable workloads'
        ],
        related_service: service,
        status: 'active'
      });
    }
  });

  const sortedRegions = Array.from(regionEmissions.entries())
    .sort((a, b) => b[1] - a[1]);

  const highCarbonRegions = ['US East (N. Virginia)', 'Asia Pacific (Singapore)', 'Middle East (Bahrain)'];
  const lowCarbonRegions = ['EU (Frankfurt)', 'Canada (Central)', 'US West (Oregon)'];

  sortedRegions.forEach(([region, emissions]) => {
    if (highCarbonRegions.some(hcr => region.includes(hcr))) {
      const alternativeRegion = lowCarbonRegions[0];
      recommendations.push({
        user_id: userId,
        category: 'region_migration',
        priority: 'medium',
        title: `Consider Migrating from ${region}`,
        description: `${region} has a higher carbon intensity. Migrating to greener regions like ${alternativeRegion} could reduce emissions by up to 50%.`,
        potential_co2_reduction: emissions * 0.5,
        action_items: [
          'Analyze workload latency requirements',
          'Evaluate data residency regulations',
          'Plan phased migration strategy',
          'Test performance in alternative regions'
        ],
        related_region: region,
        status: 'active'
      });
    }
  });

  if (totalEmissions > 10) {
    recommendations.push({
      user_id: userId,
      category: 'cost_saving',
      priority: 'medium',
      title: 'Implement AWS Compute Optimizer',
      description: 'AWS Compute Optimizer provides recommendations for optimal AWS resource configurations, which can reduce both costs and carbon emissions.',
      potential_co2_reduction: totalEmissions * 0.15,
      action_items: [
        'Enable AWS Compute Optimizer',
        'Review EC2 instance recommendations',
        'Implement Lambda memory optimization',
        'Consider Graviton-based instances for better efficiency'
      ],
      status: 'active'
    });

    recommendations.push({
      user_id: userId,
      category: 'resource_right_sizing',
      priority: 'high',
      title: 'Right-Size Storage Resources',
      description: 'Optimize EBS volumes and S3 storage classes to reduce unnecessary storage and associated emissions.',
      potential_co2_reduction: totalEmissions * 0.1,
      action_items: [
        'Identify and delete unused EBS volumes',
        'Implement S3 Intelligent-Tiering',
        'Set lifecycle policies for older data',
        'Use S3 Glacier for archival data'
      ],
      status: 'active'
    });
  }

  // Insert recommendations
  for (const rec of recommendations) {
    await AWSCarbonRecommendation.updateOne(
      { user_id: userId, title: rec.title },
      { $setOnInsert: rec },
      { upsert: true }
    );
  }
}

// POST: Upload and process CSV file
export async function POST(request: NextRequest) {
  try {
    const userId = getUserFromToken(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (!file.name.endsWith('.csv')) {
      return NextResponse.json({ error: 'Invalid file type. Please upload a CSV file.' }, { status: 400 });
    }

    const fileContent = await file.text();

    await connectDB();

    const uploadRecord = await AWSUploadHistory.create({
      user_id: userId,
      file_name: file.name,
      file_size: file.size,
      status: 'processing'
    });
    const uploadId = uploadRecord._id;

    let recordsProcessed = 0;
    let recordsFailed = 0;
    const errors: string[] = [];

    try {
      const records = parse(fileContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      }) as any[];

      if (records.length === 0) {
        throw new Error('CSV file is empty or contains only headers');
      }

      const validRecords: AWSCarbonRecord[] = [];

      for (const record of records) {
        const validation = validateRecord(record);
        if (!validation.valid) {
          recordsFailed++;
          errors.push(`Row ${recordsProcessed + recordsFailed}: ${validation.errors.join(', ')}`);
          continue;
        }

        const usageDate = parseUsageMonth(record.usage_month);
        if (!usageDate) {
          recordsFailed++;
          errors.push(`Row ${recordsProcessed + recordsFailed}: Invalid usage_month format`);
          continue;
        }

        try {
          await AWSCarbonFootprint.updateOne(
            {
              user_id: userId,
              usage_account_id: record.usage_account_id,
              product_code: record.product_code,
              location: record.location,
              usage_month: usageDate
            },
            {
              $set: {
                total_mbm_emissions_value: parseFloat(record.total_mbm_emissions_value),
                total_mbm_emissions_unit: record.total_mbm_emissions_unit || 'mtCO2e',
                total_lbm_emissions_value: parseFloat(record.total_lbm_emissions_value),
                total_lbm_emissions_unit: record.total_lbm_emissions_unit || 'mtCO2e',
                model_version: record.model_version || null,
                file_name: file.name,
                updated_at: new Date()
              }
            },
            { upsert: true }
          );

          validRecords.push({
            usage_account_id: record.usage_account_id,
            total_mbm_emissions_value: parseFloat(record.total_mbm_emissions_value),
            total_mbm_emissions_unit: record.total_mbm_emissions_unit || 'mtCO2e',
            total_lbm_emissions_value: parseFloat(record.total_lbm_emissions_value),
            total_lbm_emissions_unit: record.total_lbm_emissions_unit || 'mtCO2e',
            product_code: record.product_code,
            location: record.location,
            usage_month: record.usage_month,
            model_version: record.model_version
          });
          recordsProcessed++;

        } catch (dbError: any) {
           recordsFailed++;
           errors.push(`Row ${recordsProcessed + recordsFailed}: DB error - ${dbError.message}`);
        }
      }

      if (validRecords.length > 0) {
        await generateRecommendations(userId, validRecords);
      }

      uploadRecord.status = recordsFailed > 0 ? 'completed_with_errors' : 'completed';
      uploadRecord.records_processed = recordsProcessed;
      uploadRecord.records_failed = recordsFailed;
      uploadRecord.error_message = errors.length > 0 ? errors.slice(0, 10).join('; ') : undefined;
      uploadRecord.processing_completed_at = new Date();
      await uploadRecord.save();

      return NextResponse.json({
        success: true,
        message: `Successfully processed ${recordsProcessed} records${recordsFailed > 0 ? ` with ${recordsFailed} failures` : ''}`,
        data: {
          recordsProcessed,
          recordsFailed,
          uploadId: uploadId.toString(),
          errors: errors.slice(0, 10)
        }
      });
    } catch (parseError: any) {
      uploadRecord.status = 'failed';
      uploadRecord.error_message = parseError.message;
      uploadRecord.processing_completed_at = new Date();
      await uploadRecord.save();

      return NextResponse.json({ error: `Failed to process CSV: ${parseError.message}` }, { status: 400 });
    }
  } catch (error: any) {
    console.error('AWS tracker upload error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}

// GET: Retrieve AWS carbon footprint data and analytics
export async function GET(request: NextRequest) {
  try {
    const userId = getUserFromToken(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const timeRange = parseInt(searchParams.get('timeRange') || '6');
    const analysisType = searchParams.get('type') || 'overview';

    await connectDB();

    if (analysisType === 'overview') {
      const monthsAgo = new Date();
      monthsAgo.setMonth(monthsAgo.getMonth() - timeRange);

      const footprintQuery = { user_id: userId, usage_month: { $gte: monthsAgo } };

      const totalAgg = await AWSCarbonFootprint.aggregate([
        { $match: footprintQuery },
        { $group: {
            _id: null,
            total_emissions: { $sum: "$total_mbm_emissions_value" },
            peak_emissions: { $max: "$total_mbm_emissions_value" },
            lowest_emissions: { $min: "$total_mbm_emissions_value" },
            months: { $addToSet: "$usage_month" }
        }}
      ]);

      const totalInfo = totalAgg[0] || { total_emissions: 0, peak_emissions: 0, lowest_emissions: 0, months: [] };
      const total_months = totalInfo.months.length;
      const metricsResult = {
        total_months,
        total_emissions: totalInfo.total_emissions,
        avg_monthly_emissions: total_months > 0 ? totalInfo.total_emissions / total_months : 0,
        peak_emissions: totalInfo.peak_emissions,
        lowest_emissions: totalInfo.lowest_emissions
      };

      const trendsResult = await AWSCarbonFootprint.aggregate([
        { $match: footprintQuery },
        { $group: {
            _id: "$usage_month",
            total_mbm_emissions: { $sum: "$total_mbm_emissions_value" },
            total_lbm_emissions: { $sum: "$total_lbm_emissions_value" },
            total_records: { $sum: 1 }
        }},
        { $sort: { _id: -1 } },
        { $project: {
            metric_month: "$_id",
            total_mbm_emissions: 1,
            total_lbm_emissions: 1,
            total_records: 1
        }}
      ]);

      const servicesResult = await AWSCarbonFootprint.aggregate([
        { $match: footprintQuery },
        { $group: {
            _id: "$product_code",
            total_emissions: { $sum: "$total_mbm_emissions_value" },
            record_count: { $sum: 1 },
            avg_emissions: { $avg: "$total_mbm_emissions_value" }
        }},
        { $sort: { total_emissions: -1 } },
        { $limit: 10 },
        { $project: {
            product_code: "$_id",
            total_emissions: 1,
            record_count: 1,
            avg_emissions: 1
        }}
      ]);

      const regionsResult = await AWSCarbonFootprint.aggregate([
        { $match: footprintQuery },
        { $group: {
            _id: "$location",
            total_emissions: { $sum: "$total_mbm_emissions_value" },
            record_count: { $sum: 1 },
            avg_emissions: { $avg: "$total_mbm_emissions_value" }
        }},
        { $sort: { total_emissions: -1 } },
        { $limit: 10 },
        { $project: {
            location: "$_id",
            total_emissions: 1,
            record_count: 1,
            avg_emissions: 1
        }}
      ]);

      const recommendationsResult = await AWSCarbonRecommendation.find({
        user_id: userId,
        status: 'active'
      }).sort({ potential_co2_reduction: -1 }).limit(10).lean();

      return NextResponse.json({
        success: true,
        data: {
          metrics: metricsResult,
          trends: trendsResult,
          topServices: servicesResult,
          topRegions: regionsResult,
          recommendations: recommendationsResult
        }
      });
    }

    return NextResponse.json({ success: true, data: {} });

  } catch (error: any) {
    console.error('AWS tracker GET error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}

// DELETE: Remove specific upload or all data
export async function DELETE(request: NextRequest) {
  try {
    const userId = getUserFromToken(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const uploadId = searchParams.get('uploadId');

    await connectDB();

    if (uploadId) {
      const upload = await AWSUploadHistory.findOne({ _id: uploadId, user_id: userId });
      if (upload) {
        await AWSCarbonFootprint.deleteMany({ user_id: userId, file_name: upload.file_name });
        await upload.deleteOne();
      }
    } else {
      await AWSCarbonFootprint.deleteMany({ user_id: userId });
      await AWSCarbonRecommendation.deleteMany({ user_id: userId });
      await AWSUploadHistory.deleteMany({ user_id: userId });
    }

    return NextResponse.json({ success: true, message: 'Data deleted successfully' });

  } catch (error: any) {
    console.error('AWS tracker DELETE error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}