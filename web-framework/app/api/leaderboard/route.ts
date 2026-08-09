import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import prisma from "@/lib/prisma";

// GET — Carbon efficiency leaderboard (anonymized)
export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { userId: string };

    // Aggregate prompts by user using raw SQL
    const userAggregations: any[] = await prisma.$queryRaw`
      SELECT
        user_id,
        COUNT(*)::int as total_prompts,
        SUM(co2_grams) as total_co2_grams,
        SUM(total_tokens)::bigint as total_tokens
      FROM llmprompts
      WHERE co2_calculated = true
      GROUP BY user_id
      HAVING COUNT(*) >= 5
    `;

    // Gather metrics and user details
    const leaderboardRaw = await Promise.all(userAggregations.map(async (agg: any) => {
      const totalCo2 = Number(agg.total_co2_grams);
      const totalTokens = Number(agg.total_tokens);
      
      const co2_per_1k_tokens = totalTokens > 0 
        ? (totalCo2 / totalTokens) * 1000 
        : 0;
      
      const avg_co2_per_prompt = agg.total_prompts > 0 
        ? totalCo2 / agg.total_prompts 
        : 0;

      const badge_count = await prisma.badge.count({ where: { user_id: agg.user_id } });
      const user = await prisma.user.findUnique({
        where: { id: agg.user_id },
        select: { name: true }
      });
      
      const display_name = user && user.name 
        ? user.name.charAt(0) + '***' 
        : 'Unknown';

      return {
        id: agg.user_id,
        display_name,
        total_prompts: agg.total_prompts,
        total_co2_grams: totalCo2,
        avg_co2_per_prompt: avg_co2_per_prompt,
        total_tokens: totalTokens,
        co2_per_1k_tokens: co2_per_1k_tokens,
        badge_count: badge_count
      };
    }));

    // Sort leaderboard by efficiency (lowest co2_per_1k_tokens is best)
    leaderboardRaw.sort((a: any, b: any) => a.co2_per_1k_tokens - b.co2_per_1k_tokens);
    const leaderboard = leaderboardRaw.slice(0, 50);

    // Find current user's rank
    const userIdx = leaderboard.findIndex((r: any) => r.id === decoded.userId);
    const currentUserRank = userIdx >= 0 ? userIdx + 1 : null;
    const currentUserEntry = userIdx >= 0 ? leaderboard[userIdx] : null;

    // Enrich with rank and anonymize
    const ranked = leaderboard.map((r: any, i: number) => ({
      rank: i + 1,
      display_name: r.id === decoded.userId ? "You" : r.display_name,
      is_current_user: r.id === decoded.userId,
      total_prompts: r.total_prompts,
      total_co2_grams: parseFloat(r.total_co2_grams.toFixed(2)),
      avg_co2_per_prompt: parseFloat(r.avg_co2_per_prompt.toFixed(4)),
      co2_per_1k_tokens: parseFloat(r.co2_per_1k_tokens.toFixed(4)),
      total_tokens: r.total_tokens,
      badge_count: r.badge_count,
    }));

    return NextResponse.json({
      success: true,
      leaderboard: ranked.slice(0, 20),
      current_user: currentUserEntry ? {
        total_of: leaderboard.length,
        ...ranked[userIdx],
      } : null,
      total_participants: leaderboard.length,
    });
  } catch (err: any) {
    console.error("[leaderboard] error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
