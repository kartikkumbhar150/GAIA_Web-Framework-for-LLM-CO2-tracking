import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import connectDB from "@/lib/mongoose";
import { Project } from "@/lib/models/Project";
import { LLMPrompt } from "@/lib/models/LLMPrompt";
import { ExternalEmission } from "@/lib/models/ExternalEmission";

// GET — Project detail with analytics
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { userId: string };

    await connectDB();

    // Get project
    const projectDoc = await Project.findOne({ _id: id, user_id: decoded.userId }).lean();
    if (!projectDoc) return NextResponse.json({ error: "Project not found" }, { status: 404 });
    const project = { ...projectDoc, id: projectDoc._id.toString() };

    // Analytics summary
    const [summaryAgg] = await LLMPrompt.aggregate([
      { $match: { project_id: id, co2_calculated: true } },
      { $group: {
          _id: null,
          total_prompts: { $sum: 1 },
          total_co2_grams: { $sum: "$co2_grams" },
          total_tokens: { $sum: "$total_tokens" },
          total_energy_kwh: { $sum: "$energy_kwh" },
          total_water_liters: { $sum: "$water_liters" },
          avg_co2_per_prompt: { $avg: "$co2_grams" },
          unique_models: { $addToSet: "$model_name" }
      }}
    ]);

    const summary = summaryAgg || {
      total_prompts: 0, total_co2_grams: 0, total_tokens: 0, 
      total_energy_kwh: 0, total_water_liters: 0, avg_co2_per_prompt: 0, unique_models: []
    };
    summary.unique_models = summary.unique_models.length;

    // External emissions
    const [extSummaryAgg] = await ExternalEmission.aggregate([
      { $match: { project_id: id } },
      { $group: {
          _id: null,
          total_entries: { $sum: 1 },
          total_co2_grams: { $sum: "$co2_grams" },
          total_energy_kwh: { $sum: "$energy_kwh" },
          total_duration: { $sum: "$duration_seconds" }
      }}
    ]);
    const extSummary = extSummaryAgg || { total_entries: 0, total_co2_grams: 0, total_energy_kwh: 0, total_duration: 0 };

    // Time series (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const timeSeriesAgg = await LLMPrompt.aggregate([
      { $match: { project_id: id, co2_calculated: true, captured_at: { $gte: thirtyDaysAgo } } },
      { $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$captured_at" } },
          prompts: { $sum: 1 },
          co2_grams: { $sum: "$co2_grams" },
          tokens: { $sum: "$total_tokens" }
      }},
      { $sort: { _id: 1 } }
    ]);
    const timeSeries = timeSeriesAgg.map(r => ({
      date: r._id,
      prompts: r.prompts,
      co2_grams: r.co2_grams,
      tokens: r.tokens
    }));

    // Model breakdown
    const modelsAgg = await LLMPrompt.aggregate([
      { $match: { project_id: id, co2_calculated: true } },
      { $group: {
          _id: { model: "$model_name", llm: "$llm" },
          count: { $sum: 1 },
          total_co2: { $sum: "$co2_grams" },
          avg_co2: { $avg: "$co2_grams" }
      }},
      { $sort: { total_co2: -1 } }
    ]);
    const models = modelsAgg.map(m => ({
      model: m._id.model,
      llm: m._id.llm,
      count: m.count,
      total_co2: m.total_co2,
      avg_co2: m.avg_co2
    }));

    // Budget calculations
    const combinedCO2 = parseFloat(summary.total_co2_grams || 0) + parseFloat(extSummary.total_co2_grams || 0);
    const budgetUsedPct = project.co2_budget_grams
      ? (combinedCO2 / parseFloat(project.co2_budget_grams as any)) * 100
      : null;

    return NextResponse.json({
      success: true,
      project,
      analytics: {
        summary: {
          ...summary,
          total_prompts: parseInt(summary.total_prompts),
          total_tokens: parseInt(summary.total_tokens),
          total_co2_grams: parseFloat(parseFloat(summary.total_co2_grams || 0).toFixed(4)),
          total_energy_kwh: parseFloat(parseFloat(summary.total_energy_kwh || 0).toFixed(6)),
          combined_co2_grams: parseFloat(combinedCO2.toFixed(4)),
          budget_used_pct: budgetUsedPct ? Math.round(budgetUsedPct * 10) / 10 : null,
          remaining_budget_grams: project.co2_budget_grams
            ? Math.max(0, parseFloat(project.co2_budget_grams as any) - combinedCO2)
            : null,
        },
        external: {
          total_entries: parseInt(extSummary.total_entries),
          total_co2_grams: parseFloat(parseFloat(extSummary.total_co2_grams || 0).toFixed(4)),
          total_energy_kwh: parseFloat(parseFloat(extSummary.total_energy_kwh || 0).toFixed(6)),
          total_duration_hours: parseFloat((parseFloat(extSummary.total_duration || 0) / 3600).toFixed(2)),
        },
        timeSeries: timeSeries.map((r: any) => ({
          date: r.date,
          prompts: parseInt(r.prompts),
          co2_grams: parseFloat(parseFloat(r.co2_grams).toFixed(4)),
          tokens: parseInt(r.tokens),
        })),
        models: models.map((m: any) => ({
          model: m.model,
          llm: m.llm,
          count: parseInt(m.count),
          total_co2: parseFloat(parseFloat(m.total_co2).toFixed(4)),
          avg_co2: parseFloat(parseFloat(m.avg_co2).toFixed(4)),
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

    await connectDB();
    const project = await Project.findOneAndUpdate(
      { _id: id, user_id: decoded.userId },
      { 
        $set: {
          name: body.name,
          description: body.description,
          co2_budget_grams: body.co2_budget_grams ?? null,
          token_budget: body.token_budget ?? null,
          alert_threshold_pct: body.alert_threshold_pct
        }
      },
      { new: true }
    );

    if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ success: true, project: { ...project.toObject(), id: project._id.toString() } });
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

    await connectDB();
    await Project.updateOne(
      { _id: id, user_id: decoded.userId },
      { $set: { is_active: false } }
    );

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("[project delete] error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
