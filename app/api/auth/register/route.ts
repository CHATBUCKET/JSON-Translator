import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/app/lib/mongodb";
import { hashPassword, ACCESS_COOKIE, REFRESH_COOKIE, signAccessToken, signRefreshToken } from "@/app/lib/auth";
import { sendEmail, renderEmailTemplate } from "@/app/lib/email";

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

    const sessionUser = {
      userId: result.insertedId.toString(),
      email,
      name,
      role: "user" as const,
    };
    const accessToken = await signAccessToken(sessionUser);
    const refreshToken = await signRefreshToken(sessionUser);

    void sendEmail({
      to: email,
      subject: "Welcome to JSON Translator Studio",
      text: `Hi ${name},\n\nYour JSON Translator Studio account has been created successfully.\n\nIf you did not create this account, please contact support.`,
      html: renderEmailTemplate({
        badge: "Account Created",
        title: `Welcome, ${name}`,
        subtitle: "Your JSON Translator Studio workspace is ready.",
        bodyHtml: `<p style="margin:0 0 14px 0;">Your account (<strong style="color:#FFFFFF;">${email}</strong>) has been created successfully.</p><p style="margin:0;color:#A7B8B2;">You can now translate nested JSON, preserve ICU/placeholder tokens, and manage localization QA in one studio.</p>`,
        footerNote: "If you did not create this account, please contact support immediately.",
      }),
    });

    const res = NextResponse.json({
      user: { id: result.insertedId.toString(), name, email, role: "user" },
    });
    res.cookies.set(ACCESS_COOKIE, accessToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 15,
    });
    res.cookies.set(REFRESH_COOKIE, refreshToken, {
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
