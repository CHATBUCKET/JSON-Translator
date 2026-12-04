import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getSessionUser } from "@/app/lib/auth";
import { getUsersCollection } from "@/app/lib/mongoModels";
import { getDb } from "@/app/lib/mongodb";
import { getNextMonthResetDate, getPlanConfig } from "@/app/lib/plans";
import { decryptSecret } from "@/app/lib/crypto";

const translateProxySchema = z.object({
  text: z.string().min(1),
  targetLang: z.string().min(2).max(15),
  keyCount: z.number().int().min(1).optional(),
  batchLangCount: z.number().int().min(1).optional(),
});

async function translateWithByok(
  provider: string,
  apiKey: string,
  text: string,
  targetLang: string
): Promise<string> {
  if (provider === "deepl") {
    const res = await fetch("https://api-free.deepl.com/v2/translate", {
      method: "POST",
      headers: {
        Authorization: `DeepL-Auth-Key ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text: [text], target_lang: targetLang.toUpperCase() }),
    });
    if (!res.ok) throw new Error(`DeepL HTTP ${res.status}`);
    const data = await res.json();
    return data?.translations?.[0]?.text || text;
  }

  if (provider === "openai") {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `Translate the user text into ${targetLang}. Return ONLY the translated text, preserving placeholders.`,
          },
          { role: "user", content: text },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
    const data = await res.json();
    return data?.choices?.[0]?.message?.content?.trim() || text;
  }

  // Default: Gemini
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `Translate the following text to ${targetLang}. Return ONLY the translated text, preserving placeholders:\n\n${text}`,
              },
            ],
          },
        ],
      }),
    }
  );
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || text;
}

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = translateProxySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid translation request" }, { status: 400 });
    }

    const { text, targetLang, keyCount, batchLangCount } = parsed.data;
    const users = await getUsersCollection();
    const user = await users.findOne({ _id: new ObjectId(session.userId) });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const limits = getPlanConfig(user.plan);

    // Auto-reset monthly quota if past usageResetDate
    let monthlyCharsUsed = user.monthlyCharsUsed ?? 0;
    let usageResetDate = user.usageResetDate ? new Date(user.usageResetDate) : getNextMonthResetDate();
    if (!user.usageResetDate || new Date() >= usageResetDate) {
      monthlyCharsUsed = 0;
      usageResetDate = getNextMonthResetDate();
      await users.updateOne(
        { _id: user._id },
        { $set: { monthlyCharsUsed: 0, usageResetDate } }
      );
    }

    // Workflow gates
    if (keyCount && keyCount > limits.maxKeys) {
      return NextResponse.json(
        { error: "PLAN_LIMIT_KEYS", upgradeRequired: true },
        { status: 403 }
      );
    }
    if (batchLangCount && batchLangCount > limits.maxBatchLanguages) {
      return NextResponse.json(
        { error: "PLAN_LIMIT_BATCH", upgradeRequired: true },
        { status: 403 }
      );
    }

    // Check BYOK
    const db = await getDb();
    const settingsDoc = await db.collection("user_settings").findOne({ userId: session.userId });
    const byokEncrypted = settingsDoc?.byokApiKeyEncrypted as string | undefined;
    const byokProvider = settingsDoc?.byokProvider as string | undefined;
    const byokKey = byokEncrypted ? decryptSecret(byokEncrypted) : null;

    let translated = text;
    if (byokKey && byokProvider) {
      translated = await translateWithByok(byokProvider, byokKey, text, targetLang);
    } else {
      if (monthlyCharsUsed + text.length > limits.monthlyCharLimit) {
        return NextResponse.json(
          { error: "MONTHLY_QUOTA_EXCEEDED", upgradeRequired: true },
          { status: 403 }
        );
      }

      const res = await fetch(
        `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
          targetLang
        )}&dt=t&q=${encodeURIComponent(text)}`
      );
      if (!res.ok) {
        return NextResponse.json({ error: `Provider HTTP ${res.status}` }, { status: res.status });
      }
      const data = await res.json();
      translated =
        (Array.isArray(data?.[0])
          ? data[0]
              .map((part: unknown[]) => (typeof part?.[0] === "string" ? part[0] : ""))
              .join("")
          : text) || text;

      await users.updateOne(
        { _id: user._id },
        { $inc: { monthlyCharsUsed: text.length } }
      );
    }

    return NextResponse.json({ translated });
  } catch (err) {
    console.error("Translate proxy error:", err);
    return NextResponse.json({ error: "Translation failed" }, { status: 500 });
  }
}
