import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import connectDB from "@/lib/mongoose";
import { LLMPrompt } from "@/lib/models/LLMPrompt";

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    let decoded: { userId: string };
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { userId: string };
    } catch {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const timeRange = searchParams.get("timeRange") || "30d";
    const groupBy   = searchParams.get("groupBy")   || "day";
    const uid       = decoded.userId;

    const startDate =
      timeRange === "7d"  ? new Date(Date.now() - 7  * 86_400_000) :
      timeRange === "90d" ? new Date(Date.now() - 90 * 86_400_000) :
                            new Date(Date.now() - 30 * 86_400_000);

    await connectDB();

    // ── 1. Summary ──────────────────────────────────────────────
    const [smry] = await LLMPrompt.aggregate([
      { $match: { user_id: uid, captured_at: { $gte: startDate } } },
      { $group: {
          _id: null,
          total_prompts: { $sum: 1 },
          total_tokens: { $sum: "$total_tokens" },
          total_co2_grams: { $sum: "$co2_grams" },
          total_energy_kwh: { $sum: "$energy_kwh" },
          total_water_liters: { $sum: "$water_liters" },
          avg_co2_per_prompt: { $avg: "$co2_grams" },
          avg_tokens_per_prompt: { $avg: "$total_tokens" },
          cached_prompts: { $sum: { $cond: ["$is_cached", 1, 0] } },
          unique_models: { $addToSet: "$model_name" },
          pending_calculations: { $sum: { $cond: ["$co2_calculated", 0, 1] } }
      }}
    ]);

    const summary = smry || {
      total_prompts: 0, total_tokens: 0, total_co2_grams: 0, total_energy_kwh: 0, total_water_liters: 0,
      avg_co2_per_prompt: 0, avg_tokens_per_prompt: 0, cached_prompts: 0, unique_models: [], pending_calculations: 0
    };

    const totalCO2Kg  = (summary.total_co2_grams || 0) / 1000;
    const cacheEff    = summary.total_prompts > 0
      ? (summary.cached_prompts / summary.total_prompts) * 100
      : 0;
    const tokensSaved = summary.cached_prompts * (summary.avg_tokens_per_prompt || 0) * 0.8;
    const effScore    = Math.min(100, Math.round(
      cacheEff * 0.4 +
      Math.max(0, 100 - (summary.avg_co2_per_prompt || 0) * 10) * 0.4 +
      20
    ));

    // ── 2. Time series ──────────────────────────────────────────
    const formatStr = groupBy === 'week' ? "%Y-%U" : groupBy === 'month' ? "%Y-%m" : "%Y-%m-%d";
    const tsAgg = await LLMPrompt.aggregate([
      { $match: { user_id: uid, captured_at: { $gte: startDate }, co2_calculated: true } },
      { $group: {
          _id: { $dateToString: { format: formatStr, date: "$captured_at" } },
          prompts: { $sum: 1 },
          co2_grams: { $sum: "$co2_grams" },
          energy_kwh: { $sum: "$energy_kwh" },
          tokens: { $sum: "$total_tokens" }
      }},
      { $sort: { _id: 1 } }
    ]);

    // ── 3. Model breakdown ──────────────────────────────────────
    const modelsAgg = await LLMPrompt.aggregate([
      { $match: { user_id: uid, captured_at: { $gte: startDate }, co2_calculated: true } },
      { $group: {
          _id: { model: "$model_name", llm: "$llm" },
          usage_count: { $sum: 1 },
          total_co2_grams: { $sum: "$co2_grams" },
          total_energy_kwh: { $sum: "$energy_kwh" },
          avg_co2_per_prompt: { $avg: "$co2_grams" },
          avg_tokens_per_prompt: { $avg: "$total_tokens" }
      }},
      { $sort: { total_co2_grams: -1 } }
    ]);

    // ── 4. Hourly pattern ───────────────────────────────────────
    const hourlyAgg = await LLMPrompt.aggregate([
      { $match: { user_id: uid, co2_calculated: true } },
      { $group: {
          _id: { $hour: "$captured_at" },
          prompts: { $sum: 1 },
          avg_co2: { $avg: "$co2_grams" }
      }},
      { $sort: { _id: 1 } }
    ]);

    // ── 5. Cloud breakdown ──────────────────────────────────────
    const cloudAgg = await LLMPrompt.aggregate([
      { $match: { user_id: uid, captured_at: { $gte: startDate }, co2_calculated: true } },
      { $group: {
          _id: { provider: "$cloud_provider", region: "$cloud_region" },
          usage_count: { $sum: 1 },
          total_co2_grams: { $sum: "$co2_grams" }
      }},
      { $sort: { total_co2_grams: -1 } }
    ]);

    // ── Response ────────────────────────────────────────────────
    return NextResponse.json({
      success: true,
      data: {
        summary: {
          total_prompts:         summary.total_prompts,
          total_tokens:          summary.total_tokens,
          total_co2_kg:          parseFloat(totalCO2Kg.toFixed(3)),
          total_co2_grams:       parseFloat((summary.total_co2_grams || 0).toFixed(4)),
          total_energy_kwh:      parseFloat((summary.total_energy_kwh || 0).toFixed(4)),
          total_water_liters:    parseFloat((summary.total_water_liters || 0).toFixed(2)),
          tokens_saved:          Math.round(tokensSaved),
          efficiency_score:      effScore,
          cached_prompts:        summary.cached_prompts,
          cache_efficiency:      parseFloat(cacheEff.toFixed(1)),
          avg_co2_per_prompt:    parseFloat((summary.avg_co2_per_prompt || 0).toFixed(4)),
          avg_tokens_per_prompt: Math.round(summary.avg_tokens_per_prompt || 0),
          unique_models_used:    summary.unique_models?.length || 0,
          pending_calculations:  summary.pending_calculations,
        },
        timeSeries: tsAgg.map(r => ({
          date:       r._id,
          prompts:    r.prompts,
          co2_grams:  parseFloat((r.co2_grams || 0).toFixed(2)),
          co2_kg:     parseFloat(((r.co2_grams || 0) / 1000).toFixed(4)),
          energy_kwh: parseFloat((r.energy_kwh || 0).toFixed(4)),
          tokens:     r.tokens,
        })),
        modelBreakdown: modelsAgg.map(m => ({
          model:                 m._id.model,
          llm:                   m._id.llm,
          usage_count:           m.usage_count,
          total_co2_grams:       parseFloat((m.total_co2_grams || 0).toFixed(2)),
          total_energy_kwh:      parseFloat((m.total_energy_kwh || 0).toFixed(4)),
          avg_co2_per_prompt:    parseFloat((m.avg_co2_per_prompt || 0).toFixed(4)),
          avg_tokens_per_prompt: Math.round(m.avg_tokens_per_prompt || 0),
          efficiency_score:      Math.max(0, Math.min(100, Math.round(100 - (m.avg_co2_per_prompt || 0) * 10))),
        })),
        hourlyPattern: hourlyAgg.map(h => ({
          hour:    h._id,
          prompts: h.prompts,
          avg_co2: parseFloat((h.avg_co2 || 0).toFixed(4)),
        })),
        cloudBreakdown: cloudAgg.map(c => ({
          provider:        c._id.provider || 'unknown',
          region:          c._id.region || 'unknown',
          usage_count:     c.usage_count,
          total_co2_grams: parseFloat((c.total_co2_grams || 0).toFixed(2)),
        })),
      },
    }, { headers: { "Cache-Control": "private, max-age=25" } });

  } catch (err: any) {
    console.error("[analytics] Error:", err);
    return NextResponse.json(
      { error: "Internal Server Error", message: process.env.NODE_ENV === "development" ? err.message : undefined },
      { status: 500 }
    );
  }
}