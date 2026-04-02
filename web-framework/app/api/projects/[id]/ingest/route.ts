import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import { Project } from "@/lib/models/Project";
import { ExternalEmission } from "@/lib/models/ExternalEmission";
import { LLMPrompt } from "@/lib/models/LLMPrompt";
import { Badge } from "@/lib/models/Badge";

// POST — Ingest external emissions data (CodeCarbon, EcoLogits, custom SDK)
// Auth: Project API key in Authorization header (Bearer gaia_xxx)
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: projectId } = await params;

    // Auth via API key
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer gaia_")) {
      return NextResponse.json({ error: "Invalid API key format. Use: Bearer gaia_xxx" }, { status: 401 });
    }
    const apiKey = authHeader.slice(7);

    await connectDB();

    // Validate key and get project
    const project = await Project.findOne({ _id: projectId, api_key: apiKey });

    if (!project) return NextResponse.json({ error: "Invalid project or API key" }, { status: 401 });
    if (!project.is_active) return NextResponse.json({ error: "Project is archived" }, { status: 403 });

    const body = await request.json();
    const {
      source = "manual",
      framework,
      model_name,
      energy_kwh,
      co2_grams,
      duration_seconds,
      cpu_power_w,
      gpu_power_w,
      metadata,
    } = body;

    // Validate required fields
    if (typeof energy_kwh !== "number" || typeof co2_grams !== "number") {
      return NextResponse.json({ error: "energy_kwh and co2_grams are required numbers" }, { status: 400 });
    }

    // Insert emission record
    const record = await ExternalEmission.create({
      project_id: projectId,
      user_id: project.user_id.toString(),
      source,
      framework: framework || '',
      model_name,
      energy_kwh,
      co2_grams,
      metadata: { duration_seconds, cpu_power_w, gpu_power_w, ...metadata },
    }) as any;

    // Check budget
    let budgetWarning = null;
    if (project.co2_budget_grams) {
      const llmAgg = await LLMPrompt.aggregate([
        { $match: { project_id: projectId, co2_calculated: true } },
        { $group: { _id: null, total: { $sum: "$co2_grams" } } }
      ]);
      const extAgg = await ExternalEmission.aggregate([
        { $match: { project_id: projectId } },
        { $group: { _id: null, total: { $sum: "$co2_grams" } } }
      ]);

      const llmTotal = llmAgg[0]?.total || 0;
      const extTotal = extAgg[0]?.total || 0;
      const total_co2 = llmTotal + extTotal;

      const usedPct = (total_co2 / project.co2_budget_grams) * 100;

      if (usedPct >= 100) {
        budgetWarning = { level: "exceeded", used_pct: Math.round(usedPct * 10) / 10, message: "CO₂ budget exceeded!" };
        // We do not have a budget_alerts mongoose schema, so skipping insert here or could add one
      } else if (usedPct >= (project.alert_threshold_pct || 80)) {
        budgetWarning = { level: "warning", used_pct: Math.round(usedPct * 10) / 10, message: `CO₂ budget at ${Math.round(usedPct)}%` };
      }
    }

    // Check and award badges
    await checkAndAwardBadges(project.user_id.toString());

    return NextResponse.json({
      success: true,
      data: {
        id: record._id.toString(),
        captured_at: record.captured_at,
        co2_grams,
        energy_kwh,
      },
      budget: budgetWarning,
    }, { status: 201 });

  } catch (err: any) {
    console.error("[ingest] error:", err);
    return NextResponse.json({ error: "Internal Server Error", message: err.message }, { status: 500 });
  }
}

// Badge checking helper
async function checkAndAwardBadges(userId: string) {
  try {
    const promptCount = await LLMPrompt.countDocuments({ user_id: userId });
    
    const co2Agg = await LLMPrompt.aggregate([
      { $match: { user_id: userId, co2_calculated: true } },
      { $group: { _id: null, total: { $sum: "$co2_grams" } } }
    ]);
    const total_co2 = co2Agg[0]?.total || 0;

    const badges = [];
    if (promptCount >= 1) badges.push({ type: "first_track", title: "First Steps", desc: "Tracked your first LLM prompt", icon: "🌱" });
    if (promptCount >= 100) badges.push({ type: "tracker_100", title: "Century Tracker", desc: "Tracked 100 prompts", icon: "📊" });
    if (promptCount >= 1000) badges.push({ type: "tracker_1k", title: "Data Enthusiast", desc: "Tracked 1,000 prompts", icon: "🔥" });
    if (total_co2 > 0 && total_co2 < 100) badges.push({ type: "low_carbon", title: "Carbon Conscious", desc: "Keeping emissions under 100g", icon: "💚" });

    for (const b of badges) {
      await Badge.updateOne(
        { user_id: userId, badge_type: b.type },
        { 
          $setOnInsert: { 
            title: b.title, 
            description: b.desc, 
            icon: b.icon 
          } 
        },
        { upsert: true }
      );
    }
  } catch (e) {
    console.error("[badges] check error:", e);
  }
}
