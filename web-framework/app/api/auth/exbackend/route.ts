import { NextResponse } from "next/server";
import connectDB from "@/lib/mongoose";
import { User } from "@/lib/models/User";
import { verifyPassword } from "@/lib/password";
import { signJWT } from "@/lib/jwt";

// ✅ CORS headers for ngrok (no private network access needed)
const corsHeaders = {
  "Access-Control-Allow-Origin": "https://chatgpt.com",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

// 🔥 OPTIONS handler for preflight requests
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders,
  });
}

// 🔑 POST login
export async function POST(req: Request) {
  console.log("LOGIN API HIT");

  try {
    const { email, password } = await req.json();
    console.log("BODY:", { email, password });

    await connectDB();
    const user = await User.findOne({ email });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401, headers: corsHeaders }
      );
    }

    const valid = await verifyPassword(password, user.password || '');

    if (!valid) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401, headers: corsHeaders }
      );
    }

    const token = await signJWT({ userId: user._id.toString() });

    return NextResponse.json(
      { success: true, token },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500, headers: corsHeaders }
    );
  }
}