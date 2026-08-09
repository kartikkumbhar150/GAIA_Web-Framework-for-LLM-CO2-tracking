import { NextResponse } from "next/server";
import { signJWT } from "@/lib/jwt";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  const { email, name } = await req.json();

  if (!email) {
    return NextResponse.json({ error: "Email required" }, { status: 400 });
  }

  try {
    // Check if user exists
    let existingUser = await prisma.user.findUnique({ where: { email } });
    let userId;

    if (!existingUser) {
      // User doesn't exist - create new user
      console.log("📝 Creating new user for:", email);
      
      const newUser = await prisma.user.create({
        data: {
          name: name || email.split('@')[0],
          email: email,
        }
      });
      
      userId = newUser.id;
      console.log("✅ New user created:", userId);
    } else {
      // User exists
      userId = existingUser.id;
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
