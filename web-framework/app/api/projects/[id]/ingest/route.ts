import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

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

    // Validate key and get project
    const project = await prisma.project.findFirst({
      where: { id: projectId, api_key: apiKey }
    });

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
    const record = await prisma.externalEmission.create({
      data: {
        project_id: projectId,
        user_id: project.user_id,
        source,
        framework: framework || '',
        model_name,
        energy_kwh,
        co2_grams,
        metadata: { duration_seconds, cpu_power_w, gpu_power_w, ...metadata },
      }
    });

    // Check budget
    let budgetWarning = null;
    if (project.co2_budget_grams) {
      const llmAgg = await prisma.llmprompts.aggregate({
        where: { project_id: projectId, co2_calculated: true },
        _sum: { co2_grams: true }
      });
      const extAgg = await prisma.externalEmission.aggregate({
        where: { project_id: projectId },
        _sum: { co2_grams: true }
      });

      const llmTotal = Number(llmAgg._sum.co2_grams || 0);
      const extTotal = extAgg._sum.co2_grams || 0;
      const total_co2 = llmTotal + extTotal;

      const usedPct = (total_co2 / project.co2_budget_grams) * 100;

      if (usedPct >= 100) {
        budgetWarning = { level: "exceeded", used_pct: Math.round(usedPct * 10) / 10, message: "CO₂ budget exceeded!" };
      } else if (usedPct >= (project.alert_threshold_pct || 80)) {
        budgetWarning = { level: "warning", used_pct: Math.round(usedPct * 10) / 10, message: `CO₂ budget at ${Math.round(usedPct)}%` };
      }
    }

    // Check and award badges
    await checkAndAwardBadges(project.user_id);

    return NextResponse.json({
      success: true,
      data: {
        id: record.id,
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
    const promptCount = await prisma.llmprompts.count({ where: { user_id: userId } });
    
    const co2Agg = await prisma.llmprompts.aggregate({
      where: { user_id: userId, co2_calculated: true },
      _sum: { co2_grams: true }
    });
    const total_co2 = Number(co2Agg._sum.co2_grams || 0);

    const badges = [];
    if (promptCount >= 1) badges.push({ type: "first_track", title: "First Steps", desc: "Tracked your first LLM prompt", icon: "🌱" });
    if (promptCount >= 100) badges.push({ type: "tracker_100", title: "Century Tracker", desc: "Tracked 100 prompts", icon: "📊" });
    if (promptCount >= 1000) badges.push({ type: "tracker_1k", title: "Data Enthusiast", desc: "Tracked 1,000 prompts", icon: "🔥" });
    if (total_co2 > 0 && total_co2 < 100) badges.push({ type: "low_carbon", title: "Carbon Conscious", desc: "Keeping emissions under 100g", icon: "💚" });

    for (const b of badges) {
      await prisma.badge.upsert({
        where: {
          user_id_badge_type: { user_id: userId, badge_type: b.type }
        },
        create: {
          user_id: userId,
          badge_type: b.type,
          title: b.title,
          description: b.desc,
          icon: b.icon
        },
        update: {} // Don't update if already exists
      });
    }
  } catch (e) {
    console.error("[badges] check error:", e);
  }
}
