import { NextResponse } from "next/server";
import { getSessionUser } from "@/app/lib/auth";
import { getDb } from "@/app/lib/mongodb";
import { translationSettingsSchema } from "@/app/lib/schemas";
import { DEFAULT_SETTINGS } from "@/app/lib/translator";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = await getDb();
    const doc = await db.collection("user_settings").findOne({ userId: user.userId });
    return NextResponse.json({
      settings: doc?.settings ? { ...DEFAULT_SETTINGS, ...doc.settings } : DEFAULT_SETTINGS,
    });
  } catch (err) {
    console.error("Settings GET error:", err);
    return NextResponse.json({ error: "Failed to load settings." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = translationSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings." },
        { status: 400 }
      );
    }

    const db = await getDb();
    await db.collection("user_settings").updateOne(
      { userId: user.userId },
      { $set: { userId: user.userId, settings: parsed.data, updatedAt: new Date() } },
      { upsert: true }
    );
    return NextResponse.json({ ok: true, settings: parsed.data });
  } catch (err) {
    console.error("Settings PATCH error:", err);
    return NextResponse.json({ error: "Failed to save settings." }, { status: 500 });
  }
}

export async function DELETE() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = await getDb();
    await db.collection("user_settings").deleteOne({ userId: user.userId });
    return NextResponse.json({ ok: true, settings: DEFAULT_SETTINGS });
  } catch (err) {
    console.error("Settings DELETE error:", err);
    return NextResponse.json({ error: "Failed to reset settings." }, { status: 500 });
  }
}
