import { NextResponse } from "next/server";
import { signJWT } from "@/lib/jwt";
import connectDB from "@/lib/mongoose";
import { User } from "@/lib/models/User";

export async function POST(req: Request) {
  const { email, name } = await req.json();

  if (!email) {
    return NextResponse.json({ error: "Email required" }, { status: 400 });
  }

  try {
    await connectDB();
    
    // Check if user exists
    let existingUser = await User.findOne({ email });
    let userId;

    if (!existingUser) {
      // User doesn't exist - create new user
      console.log("📝 Creating new user for:", email);
      
      const newUser = await User.create({
        name: name || email.split('@')[0],
        email: email,
        password: '', // Empty password for OAuth users
      });
      
      userId = newUser._id.toString();
      console.log("✅ New user created:", userId);
    } else {
      // User exists
      userId = existingUser._id.toString();
      console.log("✅ Existing user found:", userId);
    }

    const token = await signJWT({ userId });

    const res = NextResponse.json({ success: true });

    res.cookies.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (error) {
    console.error("❌ OAuth JWT error:", error);
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}