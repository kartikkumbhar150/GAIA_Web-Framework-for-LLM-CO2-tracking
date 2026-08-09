import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import prisma from "@/lib/prisma";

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

    // ── 1. Summary ──────────────────────────────────────────────
    const summaryAgg = await prisma.llmprompts.aggregate({
      where: { user_id: uid, captured_at: { gte: startDate } },
      _count: { _all: true },
      _sum: {
        total_tokens: true,
        co2_grams: true,
        energy_kwh: true,
        water_liters: true
      },
      _avg: {
        co2_grams: true,
        total_tokens: true
      }
    });

    // Cached prompts count
    const cachedCount = await prisma.llmprompts.count({
      where: { user_id: uid, captured_at: { gte: startDate }, is_cached: true }
    });

    // Pending calculations count
    const pendingCount = await prisma.llmprompts.count({
      where: { user_id: uid, captured_at: { gte: startDate }, co2_calculated: false }
    });

    // Unique models
    const uniqueModels = await prisma.llmprompts.findMany({
      where: { user_id: uid, captured_at: { gte: startDate } },
      select: { model: true },
      distinct: ['model']
    });

    const totalPrompts = summaryAgg._count._all || 0;
    const totalTokens = summaryAgg._sum.total_tokens || 0;
    const totalCo2Grams = Number(summaryAgg._sum.co2_grams || 0);
    const totalEnergyKwh = Number(summaryAgg._sum.energy_kwh || 0);
    const totalWaterLiters = Number(summaryAgg._sum.water_liters || 0);
    const avgCo2PerPrompt = Number(summaryAgg._avg.co2_grams || 0);
    const avgTokensPerPrompt = Number(summaryAgg._avg.total_tokens || 0);

    const totalCO2Kg  = totalCo2Grams / 1000;
    const cacheEff    = totalPrompts > 0
      ? (cachedCount / totalPrompts) * 100
      : 0;
    const tokensSaved = cachedCount * avgTokensPerPrompt * 0.8;
    const effScore    = Math.min(100, Math.round(
      cacheEff * 0.4 +
      Math.max(0, 100 - avgCo2PerPrompt * 10) * 0.4 +
      20
    ));

    // ── 2. Time series ──────────────────────────────────────────
    const formatStr = groupBy === 'week' ? 'IYYY-IW' : groupBy === 'month' ? 'YYYY-MM' : 'YYYY-MM-DD';
    const tsAgg: any[] = await prisma.$queryRaw`
      SELECT
        TO_CHAR(captured_at, ${formatStr}) as date,
        COUNT(*)::int as prompts,
        SUM(co2_grams) as co2_grams,
        SUM(energy_kwh) as energy_kwh,
        SUM(total_tokens)::int as tokens
      FROM llmprompts
      WHERE user_id = ${uid}::uuid AND captured_at >= ${startDate} AND co2_calculated = true
      GROUP BY date
      ORDER BY date ASC
    `;

    // ── 3. Model breakdown ──────────────────────────────────────
    const modelsAgg: any[] = await prisma.$queryRaw`
      SELECT
        model,
        llm,
        COUNT(*)::int as usage_count,
        SUM(co2_grams) as total_co2_grams,
        SUM(energy_kwh) as total_energy_kwh,
        AVG(co2_grams) as avg_co2_per_prompt,
        AVG(total_tokens)::int as avg_tokens_per_prompt
      FROM llmprompts
      WHERE user_id = ${uid}::uuid AND captured_at >= ${startDate} AND co2_calculated = true
      GROUP BY model, llm
      ORDER BY total_co2_grams DESC
    `;

    // ── 4. Hourly pattern ───────────────────────────────────────
    const hourlyAgg: any[] = await prisma.$queryRaw`
      SELECT
        EXTRACT(HOUR FROM captured_at)::int as hour,
        COUNT(*)::int as prompts,
        AVG(co2_grams) as avg_co2
      FROM llmprompts
      WHERE user_id = ${uid}::uuid AND co2_calculated = true
      GROUP BY hour
      ORDER BY hour ASC
    `;

    // ── 5. Cloud breakdown ──────────────────────────────────────
    const cloudAgg: any[] = await prisma.$queryRaw`
      SELECT
        COALESCE(cloud_provider, 'unknown') as provider,
        COALESCE(cloud_region, 'unknown') as region,
        COUNT(*)::int as usage_count,
        SUM(co2_grams) as total_co2_grams
      FROM llmprompts
      WHERE user_id = ${uid}::uuid AND captured_at >= ${startDate} AND co2_calculated = true
      GROUP BY provider, region
      ORDER BY total_co2_grams DESC
    `;

    // ── Response ────────────────────────────────────────────────
    return NextResponse.json({
      success: true,
      data: {
        summary: {
          total_prompts:         totalPrompts,
          total_tokens:          totalTokens,
          total_co2_kg:          parseFloat(totalCO2Kg.toFixed(3)),
          total_co2_grams:       parseFloat(totalCo2Grams.toFixed(4)),
          total_energy_kwh:      parseFloat(totalEnergyKwh.toFixed(4)),
          total_water_liters:    parseFloat(totalWaterLiters.toFixed(2)),
          tokens_saved:          Math.round(tokensSaved),
          efficiency_score:      effScore,
          cached_prompts:        cachedCount,
          cache_efficiency:      parseFloat(cacheEff.toFixed(1)),
          avg_co2_per_prompt:    parseFloat(avgCo2PerPrompt.toFixed(4)),
          avg_tokens_per_prompt: Math.round(avgTokensPerPrompt),
          unique_models_used:    uniqueModels.length,
          pending_calculations:  pendingCount,
        },
        timeSeries: tsAgg.map((r: any) => ({
          date:       r.date,
          prompts:    r.prompts,
          co2_grams:  parseFloat((Number(r.co2_grams) || 0).toFixed(2)),
          co2_kg:     parseFloat(((Number(r.co2_grams) || 0) / 1000).toFixed(4)),
          energy_kwh: parseFloat((Number(r.energy_kwh) || 0).toFixed(4)),
          tokens:     r.tokens,
        })),
        modelBreakdown: modelsAgg.map((m: any) => ({
          model:                 m.model,
          llm:                   m.llm,
          usage_count:           m.usage_count,
          total_co2_grams:       parseFloat((Number(m.total_co2_grams) || 0).toFixed(2)),
          total_energy_kwh:      parseFloat((Number(m.total_energy_kwh) || 0).toFixed(4)),
          avg_co2_per_prompt:    parseFloat((Number(m.avg_co2_per_prompt) || 0).toFixed(4)),
          avg_tokens_per_prompt: Math.round(m.avg_tokens_per_prompt || 0),
          efficiency_score:      Math.max(0, Math.min(100, Math.round(100 - (Number(m.avg_co2_per_prompt) || 0) * 10))),
        })),
        hourlyPattern: hourlyAgg.map((h: any) => ({
          hour:    h.hour,
          prompts: h.prompts,
          avg_co2: parseFloat((Number(h.avg_co2) || 0).toFixed(4)),
        })),
        cloudBreakdown: cloudAgg.map((c: any) => ({
          provider:        c.provider,
          region:          c.region,
          usage_count:     c.usage_count,
          total_co2_grams: parseFloat((Number(c.total_co2_grams) || 0).toFixed(2)),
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