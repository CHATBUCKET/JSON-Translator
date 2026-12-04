import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/app/lib/mongodb";
import { sendEmail, renderEmailTemplate } from "@/app/lib/email";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  signAccessToken,
  signRefreshToken,
  UserRole,
  verifyPassword,
} from "@/app/lib/auth";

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

    const userAgent = req.headers.get("user-agent") || "Unknown";
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    await db.collection("users").updateOne(
      { _id: user._id },
      {
        $push: {
          loginHistory: {
            $each: [{ timestamp: new Date(), userAgent, ip }],
            $slice: -20,
          },
        } as never,
      }
    );

    const role: UserRole = user.role === "admin" ? "admin" : "user";
    const sessionUser = {
      userId: user._id.toString(),
      email: String(user.email),
      name: String(user.name),
      role,
    };
    const accessToken = await signAccessToken(sessionUser);
    const refreshToken = await signRefreshToken(sessionUser);

    const loginTime = new Date().toUTCString();
    void sendEmail({
      to: sessionUser.email,
      subject: "New Sign-In to JSON Translator Studio",
      text: `Hi ${sessionUser.name},\n\nA new sign-in to your JSON Translator Studio account was detected at ${loginTime}.\n\nIf this was not you, please reset your password immediately.`,
      html: renderEmailTemplate({
        badge: "Security Notice",
        title: "New Sign-In Detected",
        subtitle: `Signed in as ${sessionUser.email}`,
        bodyHtml: `<p style="margin:0 0 14px 0;">Hi ${sessionUser.name},</p><p style="margin:0 0 14px 0;">A new sign-in to your <strong style="color:#FFFFFF;">JSON Translator Studio</strong> account was recorded at:</p><div style="background-color:#121C19;border:1px solid #1A2924;border-radius:8px;padding:12px 16px;font-family:monospace;font-size:13px;color:#10B981;">${loginTime}</div>`,
        footerNote: "If this was not you, please reset your password immediately.",
      }),
    });

    const res = NextResponse.json({
      user: {
        id: user._id.toString(),
        name: String(user.name),
        email: String(user.email),
        role,
      },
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
    console.error("Login error:", err);
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
