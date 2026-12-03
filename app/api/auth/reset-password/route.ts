import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getUsersCollection } from "@/app/lib/mongoModels";
import { hashPassword } from "@/app/lib/auth";

const resetSchema = z.object({
  token: z.string().min(10, "Invalid reset token."),
  password: z.string().min(6, "Password must be at least 6 characters.").max(100),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input." },
        { status: 400 }
      );
    }

    const tokenHash = crypto.createHash("sha256").update(parsed.data.token).digest("hex");
    const users = await getUsersCollection();

    const user = await users.findOne({
      resetTokenHash: tokenHash,
      resetTokenExpires: { $gt: new Date() },
    } as Record<string, unknown>);

    if (!user) {
      return NextResponse.json(
        { error: "Reset token is invalid or has expired." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    await users.updateOne(
      { _id: user._id },
      {
        $set: { passwordHash, updatedAt: new Date() },
        $unset: { resetTokenHash: "", resetTokenExpires: "" },
      }
    );

    return NextResponse.json({ ok: true, message: "Password updated successfully." });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json({ error: "Failed to reset password." }, { status: 500 });
  }
}
