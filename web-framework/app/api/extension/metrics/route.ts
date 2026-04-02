import { NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import { LLMPrompt } from "@/lib/models/LLMPrompt";
import { verifyJWT } from "@/lib/jwt";

// 🔐 CORS Headers (allow extension requests)
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400", // 24 hours
};

// Handle preflight OPTIONS request
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: corsHeaders,
  });
}

export async function POST(req: Request) {
  try {
    /* ---------------- AUTH ---------------- */
    const auth = req.headers.get("authorization");
    if (!auth) {
      return NextResponse.json(
        { error: "Missing authorization header" },
        { status: 401, headers: corsHeaders }
      );
    }

    const token = auth.replace("Bearer ", "");
    const payload = await verifyJWT(token);

    if (!payload?.userId) {
      return NextResponse.json(
        { error: "Invalid or expired token" },
        { status: 401, headers: corsHeaders }
      );
    }

    /* ---------------- BODY ---------------- */
    const body = await req.json();
    
    const {
      site,
      model,
      input_tokens_before,
      input_tokens_after,
      output_tokens,
      
      // Optional fields
      input_raw,
      is_cached = false,
      energy_kwh,
      co2_grams,
      water_liters,
      cloud_provider,
      cloud_region,
      grid_zone,
      carbon_intensity_g_per_kwh
    } = body;

    /* ---------------- VALIDATION ---------------- */
    if (!site || !model) {
      return NextResponse.json(
        { error: "Missing required fields: site and model" },
        { status: 400, headers: corsHeaders }
      );
    }

    if (output_tokens == null) {
      return NextResponse.json(
        { error: "Missing output_tokens" },
        { status: 400, headers: corsHeaders }
      );
    }

    // Use input_tokens_after as the final input_tokens
    const finalInputTokens = input_tokens_after ?? input_tokens_before ?? 0;
    const finalTotalTokens = finalInputTokens + output_tokens;

    /* ---------------- INSERT INTO MongoDB ---------------- */
    await connectDB();
    
    await LLMPrompt.create({
      user_id: payload.userId,
      input_raw: input_raw ?? null,
      input_tokens: finalInputTokens,
      output_tokens: output_tokens,
      total_tokens: finalTotalTokens,
      is_cached: is_cached,
      model_name: model,
      llm: site,
      energy_kwh: energy_kwh ?? 0,
      co2_grams: co2_grams ?? 0,
      water_liters: water_liters ?? 0,
      cloud_provider: cloud_provider ?? null,
      cloud_region: cloud_region ?? null,
      grid_zone: grid_zone ?? null,
      carbon_intensity_g_per_kwh: carbon_intensity_g_per_kwh ?? null,
      co2_calculated: (co2_grams != null) // if metrics provided via extension, it's calculated
    } as any);

    console.log(`✅ Metrics saved for user ${payload.userId}: ${site} - ${model}`);
    console.log(`📊 Tokens: input=${finalInputTokens}, output=${output_tokens}`);

    return NextResponse.json(
      { 
        success: true,
        message: "Metrics saved successfully",
        data: {
          llm: site,
          model: model,
          input_tokens: finalInputTokens,
          output_tokens: output_tokens,
          total_tokens: finalTotalTokens
        }
      },
      { status: 200, headers: corsHeaders }
    );

  } catch (err) {
    console.error("❌ EXTENSION METRICS ERROR:", err);

    return NextResponse.json(
      { 
        error: "Internal server error",
        details: process.env.NODE_ENV === 'development' ? String(err) : undefined
      },
      { status: 500, headers: corsHeaders }
    );
  }
}