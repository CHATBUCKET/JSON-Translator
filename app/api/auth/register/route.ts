import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/app/lib/mongodb";
import { hashPassword, SESSION_COOKIE, signSessionToken } from "@/app/lib/auth";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters.").max(100),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input." },
        { status: 400 }
      );
    }

    const { name, email, password } = parsed.data;
    const db = await getDb();
    const users = db.collection("users");

    const existing = await users.findOne({ email });
    if (existing) {
      return NextResponse.json({ error: "Email is already registered." }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const result = await users.insertOne({
      name,
      email,
      passwordHash,
      role: "user",
      createdAt: new Date(),
    });

    const token = await signSessionToken({
      userId: result.insertedId.toString(),
      email,
      name,
      role: "user",
    });

    const res = NextResponse.json({
      user: { id: result.insertedId.toString(), name, email, role: "user" },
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
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
