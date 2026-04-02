import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import connectDB from "@/lib/mongoose";
import { LLMPrompt } from "@/lib/models/LLMPrompt";
import { Project } from "@/lib/models/Project";
import { ExternalEmission } from "@/lib/models/ExternalEmission";
import { Badge } from "@/lib/models/Badge";

// GET — Get user badges + check and award new ones
export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { userId: string };
    const userId = decoded.userId;

    await connectDB();

    // Get user stats for badge evaluation
    const totalPrompts = await LLMPrompt.countDocuments({ user_id: userId });
    
    const co2Agg = await LLMPrompt.aggregate([
      { $match: { user_id: userId, co2_calculated: true } },
      { $group: { _id: null, total_co2: { $sum: "$co2_grams" } } }
    ]);
    const totalCo2 = co2Agg[0]?.total_co2 || 0;

    const tokensAgg = await LLMPrompt.aggregate([
      { $match: { user_id: userId } },
      { $group: { _id: null, total_tokens: { $sum: "$total_tokens" } } }
    ]);
    const totalTokens = tokensAgg[0]?.total_tokens || 0;

    const projectCount = await Project.countDocuments({ user_id: userId, is_active: true });
    const extCount = await ExternalEmission.countDocuments({ user_id: userId });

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

    // Award new badges
    for (const b of allBadges) {
      if (b.condition) {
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
    }

    // Get all earned badges
    const badges = await Badge.find({ user_id: userId }).sort({ earned_at: 1 }).lean();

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
