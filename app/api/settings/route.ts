import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/app/lib/auth";
import { getDb } from "@/app/lib/mongodb";
import { translationSettingsSchema } from "@/app/lib/schemas";
import { DEFAULT_SETTINGS } from "@/app/lib/translator";
import { decryptSecret, encryptSecret } from "@/app/lib/crypto";

const byokPatchSchema = z.object({
  byokProvider: z.enum(["gemini", "openai", "deepl"]).nullable().optional(),
  byokApiKey: z.string().max(300).nullable().optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = await getDb();
    const doc = await db.collection("user_settings").findOne({ userId: user.userId });

    let byokKeyLast4 = "";
    if (doc?.byokApiKeyEncrypted) {
      const decrypted = decryptSecret(String(doc.byokApiKeyEncrypted));
      if (decrypted) byokKeyLast4 = decrypted.slice(-4);
    }

    return NextResponse.json({
      settings: doc?.settings ? { ...DEFAULT_SETTINGS, ...doc.settings } : DEFAULT_SETTINGS,
      byokProvider: doc?.byokProvider || null,
      hasByokKey: Boolean(doc?.byokApiKeyEncrypted),
      byokKeyLast4,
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
    const db = await getDb();

    // Handle BYOK update if provided
    if ("byokProvider" in body || "byokApiKey" in body) {
      const byokParsed = byokPatchSchema.safeParse(body);
      if (!byokParsed.success) {
        return NextResponse.json({ error: "Invalid BYOK configuration." }, { status: 400 });
      }
      const update: Record<string, unknown> = { userId: user.userId, updatedAt: new Date() };
      if (byokParsed.data.byokProvider !== undefined) {
        update.byokProvider = byokParsed.data.byokProvider;
      }
      if (byokParsed.data.byokApiKey === null || byokParsed.data.byokApiKey === "") {
        update.byokApiKeyEncrypted = null;
      } else if (typeof byokParsed.data.byokApiKey === "string") {
        update.byokApiKeyEncrypted = encryptSecret(byokParsed.data.byokApiKey.trim());
      }

      await db.collection("user_settings").updateOne(
        { userId: user.userId },
        { $set: update },
        { upsert: true }
      );

      const doc = await db.collection("user_settings").findOne({ userId: user.userId });
      const decrypted = doc?.byokApiKeyEncrypted
        ? decryptSecret(String(doc.byokApiKeyEncrypted))
        : null;
      return NextResponse.json({
        ok: true,
        byokProvider: doc?.byokProvider || null,
        hasByokKey: Boolean(doc?.byokApiKeyEncrypted),
        byokKeyLast4: decrypted ? decrypted.slice(-4) : "",
      });
    }

    const parsed = translationSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings." },
        { status: 400 }
      );
    }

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
    await db.collection("user_settings").updateOne(
      { userId: user.userId },
      { $set: { settings: DEFAULT_SETTINGS, updatedAt: new Date() } }
    );
    return NextResponse.json({ ok: true, settings: DEFAULT_SETTINGS });
  } catch (err) {
    console.error("Settings DELETE error:", err);
    return NextResponse.json({ error: "Failed to reset settings." }, { status: 500 });
  }
}
