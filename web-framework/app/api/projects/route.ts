import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import prisma from "@/lib/prisma";

// GET — List user's projects with usage summaries
export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { userId: string };

    const projectsObj = await prisma.project.findMany({
      where: { user_id: decoded.userId, is_active: true },
      orderBy: { created_at: 'desc' }
    });
    
    // Manual merge to mimic the lateral joins which might be simpler since project count is usually low
    const projects = await Promise.all(projectsObj.map(async (p) => {
      const pidStr = p.id;
      
      const llmAgg = await prisma.llmprompts.aggregate({
        where: { project_id: pidStr, co2_calculated: true },
        _count: { _all: true },
        _sum: {
          co2_grams: true,
          total_tokens: true,
          energy_kwh: true
        }
      });
      
      const extAgg = await prisma.externalEmission.aggregate({
        where: { project_id: pidStr },
        _sum: {
          co2_grams: true,
          energy_kwh: true
        }
      });

      const prompt_count = llmAgg._count._all || 0;
      const total_co2 = Number(llmAgg._sum.co2_grams || 0);
      const total_tokens = llmAgg._sum.total_tokens || 0;
      const total_energy = Number(llmAgg._sum.energy_kwh || 0);

      const ext_co2 = extAgg._sum.co2_grams || 0;
      const ext_energy = extAgg._sum.energy_kwh || 0;

      return {
        ...p,
        total_prompts: prompt_count,
        total_co2_grams: total_co2,
        total_tokens: total_tokens,
        total_energy_kwh: total_energy,
        external_co2_grams: ext_co2,
        external_energy_kwh: ext_energy,
      };
    }));

    // Calculate budget usage
    const enriched = projects.map((p: any) => {
      const combinedCO2 = parseFloat(p.total_co2_grams) + parseFloat(p.external_co2_grams);
      const budgetUsedPct = p.co2_budget_grams
        ? Math.min(100, (combinedCO2 / parseFloat(p.co2_budget_grams)) * 100)
        : null;
      const tokenUsedPct = p.token_budget
        ? Math.min(100, (parseInt(p.total_tokens) / p.token_budget) * 100)
        : null;

      return {
        ...p,
        combined_co2_grams: combinedCO2,
        budget_used_pct: budgetUsedPct ? Math.round(budgetUsedPct * 10) / 10 : null,
        token_used_pct: tokenUsedPct ? Math.round(tokenUsedPct * 10) / 10 : null,
        status: budgetUsedPct === null
          ? "unlimited"
          : budgetUsedPct >= 100 ? "exceeded"
          : budgetUsedPct >= (p.alert_threshold_pct || 80) ? "warning"
          : "healthy",
      };
    });

    return NextResponse.json({ success: true, projects: enriched });
  } catch (err: any) {
    console.error("[projects] GET error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// POST — Create a new project
export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { userId: string };

    const body = await request.json();
    const { name, description, co2_budget_grams, token_budget, alert_threshold_pct } = body;

    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json({ error: "Project name is required" }, { status: 400 });
    }

    // Generate API key for SDK integration
    const crypto = require("crypto");
    const apiKey = `gaia_${crypto.randomBytes(24).toString("hex")}`;

    const newProject = await prisma.project.create({
      data: {
        user_id: decoded.userId,
        name: name.trim(),
        description: description || null,
        co2_budget_grams: co2_budget_grams || null,
        token_budget: token_budget || null,
        alert_threshold_pct: alert_threshold_pct || 80,
        api_key: apiKey,
      }
    });

    return NextResponse.json({ success: true, project: newProject }, { status: 201 });
  } catch (err: any) {
    console.error("[projects] POST error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
