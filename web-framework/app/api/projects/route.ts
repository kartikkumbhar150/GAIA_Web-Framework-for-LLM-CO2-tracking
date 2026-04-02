import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import connectDB from "@/lib/mongoose";
import { Project } from "@/lib/models/Project";
import { LLMPrompt } from "@/lib/models/LLMPrompt";
import { ExternalEmission } from "@/lib/models/ExternalEmission";

// GET — List user's projects with usage summaries
export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { userId: string };

    await connectDB();

    const projectsObj = await Project.find({ user_id: decoded.userId, is_active: true }).sort({ created_at: -1 }).lean();
    
    // Manual merge to mimic the lateral joins which might be simpler since project count is usually low
    const projects = await Promise.all(projectsObj.map(async (p) => {
      const pidStr = p._id.toString();
      const llmAgg = await LLMPrompt.aggregate([
        { $match: { project_id: pidStr, co2_calculated: true } },
        { $group: { 
            _id: null, 
            prompt_count: { $sum: 1 }, 
            total_co2: { $sum: "$co2_grams" }, 
            total_tokens: { $sum: "$total_tokens" }, 
            total_energy: { $sum: "$energy_kwh" } 
          } 
        }
      ]);
      const extAgg = await ExternalEmission.aggregate([
        { $match: { project_id: pidStr } },
        { $group: { 
            _id: null, 
            ext_co2: { $sum: "$co2_grams" }, 
            ext_energy: { $sum: "$energy_kwh" } 
          } 
        }
      ]);

      const llmStats = llmAgg[0] || { prompt_count: 0, total_co2: 0, total_tokens: 0, total_energy: 0 };
      const extStats = extAgg[0] || { ext_co2: 0, ext_energy: 0 };

      return {
        ...p,
        id: p._id.toString(),
        total_prompts: llmStats.prompt_count,
        total_co2_grams: llmStats.total_co2,
        total_tokens: llmStats.total_tokens,
        total_energy_kwh: llmStats.total_energy,
        external_co2_grams: extStats.ext_co2,
        external_energy_kwh: extStats.ext_energy,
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

    await connectDB();
    const newProject = await Project.create({
      user_id: decoded.userId,
      name: name.trim(),
      description: description || null,
      co2_budget_grams: co2_budget_grams || null,
      token_budget: token_budget || null,
      alert_threshold_pct: alert_threshold_pct || 80,
      api_key: apiKey,
    }) as any;

    return NextResponse.json({ success: true, project: { ...newProject.toObject(), id: newProject._id.toString() } }, { status: 201 });
  } catch (err: any) {
    console.error("[projects] POST error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
