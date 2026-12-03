import { NextResponse } from "next/server";
import crypto from "crypto";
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
