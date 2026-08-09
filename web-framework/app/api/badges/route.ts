import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import prisma from "@/lib/prisma";

// GET — Get user badges + check and award new ones
export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { userId: string };
    const userId = decoded.userId;

    // Get user stats for badge evaluation
    const totalPrompts = await prisma.llmprompts.count({ where: { user_id: userId } });
    
    const co2Agg = await prisma.llmprompts.aggregate({
      where: { user_id: userId, co2_calculated: true },
      _sum: { co2_grams: true }
    });
    const totalCo2 = Number(co2Agg._sum.co2_grams || 0);

    const tokensAgg = await prisma.llmprompts.aggregate({
      where: { user_id: userId },
      _sum: { total_tokens: true }
    });
    const totalTokens = tokensAgg._sum.total_tokens || 0;

    const projectCount = await prisma.project.count({ where: { user_id: userId, is_active: true } });
    const extCount = await prisma.externalEmission.count({ where: { user_id: userId } });

    // Define all badges
    const allBadges = [
      { type: "first_track", title: "First Steps", desc: "Tracked your first LLM prompt", icon: "🌱", condition: totalPrompts >= 1 },
      { type: "tracker_100", title: "Century Tracker", desc: "Tracked 100 prompts", icon: "📊", condition: totalPrompts >= 100 },
      { type: "tracker_1k", title: "Data Enthusiast", desc: "Tracked 1,000 prompts", icon: "🔥", condition: totalPrompts >= 1000 },
      { type: "tracker_10k", title: "Power User", desc: "Tracked 10,000 prompts", icon: "⚡", condition: totalPrompts >= 10000 },
      { type: "low_carbon", title: "Carbon Conscious", desc: "Keeping emissions under 100g", icon: "💚", condition: totalCo2 > 0 && totalCo2 < 100 },
      { type: "co2_saver_1kg", title: "Kilo Saver", desc: "Tracked over 1kg CO₂ (awareness!)", icon: "🌍", condition: totalCo2 >= 1000 },
      { type: "tokens_100k", title: "Token Master", desc: "Tracked 100K tokens", icon: "🎯", condition: totalTokens >= 100000 },
      { type: "tokens_1m", title: "Million Tokens", desc: "Tracked 1M tokens", icon: "💎", condition: totalTokens >= 1000000 },
      { type: "project_creator", title: "Project Pioneer", desc: "Created your first project", icon: "📁", condition: projectCount >= 1 },
      { type: "multi_project", title: "Multi-Tracker", desc: "Managing 3+ projects", icon: "🗂️", condition: projectCount >= 3 },
      { type: "sdk_integrator", title: "SDK Integrator", desc: "First external emission report", icon: "🔧", condition: extCount >= 1 },
      { type: "ml_tracker", title: "ML Green Trainer", desc: "Tracked 10+ ML training runs", icon: "🤖", condition: extCount >= 10 },
    ];

    // Award new badges (upsert)
    for (const b of allBadges) {
      if (b.condition) {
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
    }

    // Get all earned badges
    const badges = await prisma.badge.findMany({
      where: { user_id: userId },
      orderBy: { earned_at: 'asc' }
    });

    // All possible badges with earned status
    const badgeList = allBadges.map(b => ({
      ...b,
      earned: badges.some((eb: any) => eb.badge_type === b.type),
      earned_at: badges.find((eb: any) => eb.badge_type === b.type)?.earned_at || null,
      condition: undefined,
    }));

    return NextResponse.json({
      success: true,
      earned_count: badges.length,
      total_count: allBadges.length,
      badges: badgeList,
    });
  } catch (err: any) {
    console.error("[badges] error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
