import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import prisma from "@/lib/prisma";

// GET — Project detail with analytics
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { userId: string };

    // Get project
    const project = await prisma.project.findFirst({
      where: { id: id, user_id: decoded.userId }
    });
    
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    // Analytics summary
    const summaryAgg = await prisma.llmprompts.aggregate({
      where: { project_id: id, co2_calculated: true },
      _count: { _all: true },
      _sum: {
        co2_grams: true,
        total_tokens: true,
        energy_kwh: true,
        water_liters: true
      },
      _avg: { co2_grams: true }
    });

    // Unique models count
    const uniqueModels = await prisma.llmprompts.findMany({
      where: { project_id: id, co2_calculated: true },
      select: { model: true },
      distinct: ['model']
    });

    const summary = {
      total_prompts: summaryAgg._count._all || 0,
      total_co2_grams: Number(summaryAgg._sum.co2_grams || 0),
      total_tokens: summaryAgg._sum.total_tokens || 0,
      total_energy_kwh: Number(summaryAgg._sum.energy_kwh || 0),
      total_water_liters: Number(summaryAgg._sum.water_liters || 0),
      avg_co2_per_prompt: Number(summaryAgg._avg.co2_grams || 0),
      unique_models: uniqueModels.length
    };

    // External emissions
    const extSummaryAgg = await prisma.externalEmission.aggregate({
      where: { project_id: id },
      _count: { _all: true },
      _sum: {
        co2_grams: true,
        energy_kwh: true
      }
    });

    const extSummary = {
      total_entries: extSummaryAgg._count._all || 0,
      total_co2_grams: Number(extSummaryAgg._sum.co2_grams || 0),
      total_energy_kwh: Number(extSummaryAgg._sum.energy_kwh || 0),
      total_duration: 0 // Duration removed/unsupported in current schema, defaulting to 0
    };

    // Time series (last 30 days) using raw SQL
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const timeSeriesRaw: any[] = await prisma.$queryRaw`
      SELECT
        TO_CHAR(captured_at, 'YYYY-MM-DD') as date,
        COUNT(*)::int as prompts,
        SUM(co2_grams) as co2_grams,
        SUM(total_tokens)::int as tokens
      FROM llmprompts
      WHERE project_id = ${id}::uuid AND co2_calculated = true AND captured_at >= ${thirtyDaysAgo}
      GROUP BY date
      ORDER BY date ASC
    `;

    const timeSeries = timeSeriesRaw.map(r => ({
      date: r.date,
      prompts: r.prompts,
      co2_grams: Number(r.co2_grams),
      tokens: r.tokens
    }));

    // Model breakdown using raw SQL
    const modelsRaw: any[] = await prisma.$queryRaw`
      SELECT
        model,
        llm,
        COUNT(*)::int as count,
        SUM(co2_grams) as total_co2,
        AVG(co2_grams) as avg_co2
      FROM llmprompts
      WHERE project_id = ${id}::uuid AND co2_calculated = true
      GROUP BY model, llm
      ORDER BY total_co2 DESC
    `;

    const models = modelsRaw.map(m => ({
      model: m.model,
      llm: m.llm,
      count: m.count,
      total_co2: Number(m.total_co2),
      avg_co2: Number(m.avg_co2)
    }));

    // Budget calculations
    const combinedCO2 = summary.total_co2_grams + extSummary.total_co2_grams;
    const budgetUsedPct = project.co2_budget_grams
      ? (combinedCO2 / project.co2_budget_grams) * 100
      : null;

    return NextResponse.json({
      success: true,
      project,
      analytics: {
        summary: {
          ...summary,
          total_co2_grams: parseFloat((summary.total_co2_grams).toFixed(4)),
          total_energy_kwh: parseFloat((summary.total_energy_kwh).toFixed(6)),
          combined_co2_grams: parseFloat(combinedCO2.toFixed(4)),
          budget_used_pct: budgetUsedPct ? Math.round(budgetUsedPct * 10) / 10 : null,
          remaining_budget_grams: project.co2_budget_grams
            ? Math.max(0, project.co2_budget_grams - combinedCO2)
            : null,
        },
        external: {
          ...extSummary,
          total_co2_grams: parseFloat((extSummary.total_co2_grams).toFixed(4)),
          total_energy_kwh: parseFloat((extSummary.total_energy_kwh).toFixed(6)),
          total_duration_hours: 0,
        },
        timeSeries: timeSeries.map(r => ({
          ...r,
          co2_grams: parseFloat((r.co2_grams).toFixed(4)),
        })),
        models: models.map(m => ({
          ...m,
          total_co2: parseFloat((m.total_co2).toFixed(4)),
          avg_co2: parseFloat((m.avg_co2).toFixed(4)),
        })),
      },
    });
  } catch (err: any) {
    console.error("[project detail] error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// PUT — Update project
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { userId: string };
    const body = await request.json();

    const project = await prisma.project.updateMany({
      where: { id: id, user_id: decoded.userId },
      data: {
        name: body.name,
        description: body.description,
        co2_budget_grams: body.co2_budget_grams ?? null,
        token_budget: body.token_budget ?? null,
        alert_threshold_pct: body.alert_threshold_pct
      }
    });

    if (project.count === 0) return NextResponse.json({ error: "Not found or no permission" }, { status: 404 });
    
    // Fetch updated project
    const updatedProject = await prisma.project.findUnique({ where: { id: id } });
    
    return NextResponse.json({ success: true, project: updatedProject });
  } catch (err: any) {
    console.error("[project update] error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// DELETE — Soft delete
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { userId: string };

    await prisma.project.updateMany({
      where: { id: id, user_id: decoded.userId },
      data: { is_active: false }
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("[project delete] error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
