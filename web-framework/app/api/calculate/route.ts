// app/api/calculate/route.ts
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import prisma from "@/lib/prisma";

const FLASK_SERVICE_URL = process.env.FLASK_SERVICE_URL || "http://localhost:5001";

interface CalculateRequest {
  model_name: string;
  input_tokens: number;
  output_tokens: number;
  cached?: boolean;
  cloud_provider?: string;
  cloud_region?: string;
  input_raw?: number;
  llm?: string;
}

interface FlaskResult {
  timestamp: string;
  model: string;
  provider: string;
  cloud: { provider: string; region: string; grid_zone: string };
  grid_data: { carbon_intensity_g_per_kwh: number };
  tokens: { input: number; output: number; total: number };
  energy_kwh: number;
  co2_grams: number;
  water_liters: number;
  assumptions: { cached: boolean };
  confidence_interval: string;
}

export async function POST(request: NextRequest) {
  // ── Auth ──────────────────────────────────────────────────────
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let decoded: { userId: string; email: string };
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET as string) as typeof decoded;
  } catch {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  // ── Parse & validate body ─────────────────────────────────────
  let body: CalculateRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.model_name || typeof body.model_name !== "string") {
    return NextResponse.json({ error: "model_name is required" }, { status: 400 });
  }
  if (typeof body.input_tokens !== "number" || body.input_tokens < 0) {
    return NextResponse.json({ error: "input_tokens must be a non-negative number" }, { status: 400 });
  }
  if (typeof body.output_tokens !== "number" || body.output_tokens < 0) {
    return NextResponse.json({ error: "output_tokens must be a non-negative number" }, { status: 400 });
  }

  // ── Call Flask ────────────────────────────────────────────────
  let calc: FlaskResult;
  try {
    const flaskRes = await fetch(`${FLASK_SERVICE_URL}/calculate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model_name:     body.model_name,
        input_tokens:   body.input_tokens,
        output_tokens:  body.output_tokens,
        cached:         body.cached ?? false,
        cloud_provider: body.cloud_provider ?? "gcp",
        cloud_region:   body.cloud_region   ?? "asia-south1",
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!flaskRes.ok) {
      const txt = await flaskRes.text();
      console.error("[calculate] Flask error:", txt);
      return NextResponse.json(
        { error: "Calculation service error", details: txt },
        { status: flaskRes.status }
      );
    }

    calc = await flaskRes.json();
  } catch (err: any) {
    console.error("[calculate] Flask unreachable:", err.message);
    return NextResponse.json(
      { error: "Calculation service unreachable", message: err.message },
      { status: 503 }
    );
  }

  // ── Persist to DB ─────────────────────────────────────────────
  try {
    const record = await prisma.llmprompts.create({
      data: {
        user_id: decoded.userId,
        input_raw: body.input_raw ?? null,
        input_tokens: calc.tokens.input,
        output_tokens: calc.tokens.output,
        is_cached: calc.assumptions.cached,
        model: calc.model,
        llm: body.llm ?? calc.provider,
        energy_kwh: calc.energy_kwh,
        co2_grams: calc.co2_grams,
        water_liters: calc.water_liters,
        cloud_provider: calc.cloud.provider,
        cloud_region: calc.cloud.region,
        grid_zone: calc.cloud.grid_zone,
        carbon_intensity_g_per_kwh: calc.grid_data.carbon_intensity_g_per_kwh,
        captured_at: new Date(calc.timestamp),
        co2_calculated: true,
      }
    });

    // Quick 30-day summary for the response
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const summaryAgg = await prisma.llmprompts.aggregate({
      where: { user_id: decoded.userId, captured_at: { gte: thirtyDaysAgo } },
      _count: { _all: true },
      _sum: {
        total_tokens: true,
        co2_grams: true,
        energy_kwh: true
      }
    });

    const s = {
      total_prompts: summaryAgg._count._all || 0,
      total_tokens: summaryAgg._sum.total_tokens || 0,
      total_co2_grams: Number(summaryAgg._sum.co2_grams || 0),
      total_energy_kwh: Number(summaryAgg._sum.energy_kwh || 0)
    };

    return NextResponse.json({
      success: true,
      data: {
        id:         record.id.toString(),
        captured_at: record.captured_at,
        model:      calc.model,
        provider:   calc.provider,
        tokens:     calc.tokens,
        impact: {
          energy_kwh:  calc.energy_kwh,
          co2_grams:   calc.co2_grams,
          co2_kg:      (calc.co2_grams / 1000).toFixed(4),
          water_liters: calc.water_liters,
        },
        cloud:               calc.cloud,
        grid_data:           calc.grid_data,
        cached:              calc.assumptions.cached,
        confidence_interval: calc.confidence_interval,
        summary_30d: {
          total_prompts:   s.total_prompts,
          total_tokens:    s.total_tokens,
          total_co2_kg:    (s.total_co2_grams / 1000).toFixed(3),
          total_energy_kwh: s.total_energy_kwh.toFixed(4),
        },
      },
    }, { status: 201, headers: { "Cache-Control": "no-store" } });

  } catch (err: any) {
    console.error("[calculate] DB insert error:", err.message);
    return NextResponse.json(
      { error: "Database error", message: process.env.NODE_ENV === "development" ? err.message : undefined },
      { status: 500 }
    );
  }
}

// GET — list supported models (proxy to Flask)
export async function GET() {
  try {
    const res = await fetch(`${FLASK_SERVICE_URL}/models`, {
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) throw new Error(`Flask returned ${res.status}`);
    const models = await res.json();
    return NextResponse.json({ success: true, data: models }, {
      headers: { "Cache-Control": "public, max-age=3600" },
    });
  } catch (err: any) {
    return NextResponse.json({ error: "Could not fetch models", message: err.message }, { status: 503 });
  }
}