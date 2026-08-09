import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { signJWT } from "@/lib/jwt";

export async function POST(req: Request) {
  try {
    const { name, email, password } = await req.json();

    if (!name || !email || !password) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const password_hash = await hashPassword(password);

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json({ error: "User already exists" }, { status: 400 });
    }

    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        password_hash,
      }
    });

    const token = await signJWT({ userId: newUser.id });

    const res = NextResponse.json({ success: true });
    const isSecure = req.headers.get("x-forwarded-proto") === "https" || req.url.startsWith("https://");
    res.cookies.set("token", token, {
      httpOnly: true,
      secure: isSecure,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return res;
  } catch (err: any) {
    console.error("Signup Error:", err);
    return NextResponse.json({ 
      error: "Signup failed", 
      message: err.message || "Unknown error" 
    }, { status: 500 });
  }
}
