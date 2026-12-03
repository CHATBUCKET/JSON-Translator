import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/app/lib/mongodb";
import { SESSION_COOKIE, signSessionToken, verifyPassword } from "@/app/lib/auth";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
  password: z.string().min(1, "Password is required."),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials." },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const db = await getDb();
    const user = await db.collection("users").findOne({ email });

    if (!user || typeof user.passwordHash !== "string") {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const role = user.role === "admin" ? "admin" : "user";
    const token = await signSessionToken({
      userId: user._id.toString(),
      email: String(user.email),
      name: String(user.name),
      role,
    });

    const res = NextResponse.json({
      user: {
        id: user._id.toString(),
        name: String(user.name),
        email: String(user.email),
        role,
      },
    });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
