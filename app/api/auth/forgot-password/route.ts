import { NextResponse } from "next/server";
import crypto from "crypto";
import { sendEmail, renderEmailTemplate } from "@/app/lib/email";
import { z } from "zod";
import { getUsersCollection } from "@/app/lib/mongoModels";

const forgotSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email." },
        { status: 400 }
      );
    }

    const users = await getUsersCollection();
    const user = await users.findOne({ email: parsed.data.email });

    if (!user) {
      // Do not reveal whether the email exists
      return NextResponse.json({
        ok: true,
        message: "If that email is registered, a reset link has been generated.",
      });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expires = new Date(Date.now() + 15 * 60 * 1000);

    await users.updateOne(
      { _id: user._id },
      { $set: { resetTokenHash: tokenHash, resetTokenExpires: expires, updatedAt: new Date() } }
    );

    const resetUrl = `/reset-password?token=${rawToken}`;
    const origin = req.headers.get("origin") || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const fullResetUrl = `${origin}${resetUrl}`;

    await sendEmail({
      to: parsed.data.email,
      subject: "Reset your JSON Translator Studio password",
      text: `You requested a password reset.\n\nOpen this link to set a new password (valid for 15 minutes):\n${fullResetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
      html: renderEmailTemplate({
        badge: "Password Reset",
        title: "Reset Your Password",
        subtitle: "Use the button below to choose a new password.",
        bodyHtml: `<p style="margin:0 0 14px 0;">We received a request to reset the password for <strong style="color:#FFFFFF;">${parsed.data.email}</strong>.</p><p style="margin:0;color:#A7B8B2;">This link is valid for <strong style="color:#FFFFFF;">15 minutes</strong>. If you did not request a password reset, you can safely ignore this email.</p>`,
        ctaLabel: "Reset Password",
        ctaUrl: fullResetUrl,
        footerNote: "For your security, this password reset link expires in 15 minutes.",
      }),
    });

    return NextResponse.json({
      ok: true,
      message: "Password reset link generated.",
      resetUrl,
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json({ error: "Failed to process request." }, { status: 500 });
  }
}
