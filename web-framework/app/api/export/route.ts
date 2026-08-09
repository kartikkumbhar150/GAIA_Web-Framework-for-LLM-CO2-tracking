import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { userId: string };

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");

    const llmWhere: any = { user_id: decoded.userId };
    const extWhere: any = { user_id: decoded.userId };
    if (projectId) {
      llmWhere.project_id = projectId;
      extWhere.project_id = projectId;
    }

    const llmPrompts = await prisma.llmprompts.findMany({
      where: llmWhere,
      orderBy: { captured_at: 'desc' }
    });

    const externalEmissions = await prisma.externalEmission.findMany({
      where: extWhere,
      orderBy: { captured_at: 'desc' }
    });

    const llmRows = llmPrompts.map((p: any) => ({
      captured_at: p.captured_at,
      model: p.model,
      llm: p.llm,
      total_tokens: p.total_tokens,
      co2_grams: Number(p.co2_grams),
      energy_kwh: Number(p.energy_kwh),
      water_liters: Number(p.water_liters)
    }));

    const extRows = externalEmissions.map((e: any) => ({
      captured_at: e.captured_at,
      model: e.source,
      llm: e.framework,
      total_tokens: 0,
      co2_grams: e.co2_grams,
      energy_kwh: e.energy_kwh,
      water_liters: 0
    }));

    // Combine and sort
    const allRows = [...llmRows, ...extRows].sort((a, b) => 
      new Date(b.captured_at).getTime() - new Date(a.captured_at).getTime()
    );

    // Generate CSV
    const headers = ["Date", "Model/Source", "Provider/Framework", "Tokens", "Energy (kWh)", "Water (Liters)", "CO2 (grams)"];
    
    const csvContent = [
      headers.join(","),
      ...allRows.map(row => {
        return [
          new Date(row.captured_at).toISOString(),
          `"${row.model || ''}"`,
          `"${row.llm || ''}"`,
          row.total_tokens || 0,
          row.energy_kwh || 0,
          row.water_liters || 0,
          row.co2_grams || 0
        ].join(",");
      })
    ].join("\n");

    return new NextResponse(csvContent, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="gaia_export_${new Date().toISOString().split('T')[0]}.csv"`,
      },
      status: 200,
    });
  } catch (err: any) {
    console.error("[export] error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
