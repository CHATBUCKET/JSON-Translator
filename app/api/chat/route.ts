import { NextResponse } from "next/server";
import { z } from "zod";

const chatSchema = z.object({
  message: z.string().trim().min(1).max(1000),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = chatSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid message." }, { status: 400 });
    }

    const geminiKey = process.env.GEMINI_API_KEY;
    console.log("[Chat API] GEMINI_API_KEY present:", Boolean(geminiKey));

    if (geminiKey) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 12000);
        const res = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent",
          {
            method: "POST",
            signal: controller.signal,
            headers: {
              "Content-Type": "application/json",
              "X-goog-api-key": geminiKey,
            },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: parsed.data.message }] }],
            }),
          }
        );
        clearTimeout(timeoutId);
        console.log("[Chat API] Gemini status:", res.status);
        if (res.ok) {
          const data = await res.json();
          const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (reply) return NextResponse.json({ reply });
        } else {
          console.error("[Chat API] Gemini error body:", await res.text());
        }
      } catch (geminiErr) {
        console.error("[Chat API] Gemini fetch failed:", geminiErr);
      }
    }

    // Free, no-API-key fallback via Pollinations AI (POST avoids URL length limits)
    const freeRes = await fetch("https://text.pollinations.ai/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [{ role: "user", content: parsed.data.message }],
      }),
    });
    console.log("[Chat API] Pollinations status:", freeRes.status);
    if (!freeRes.ok) {
      console.error("[Chat API] Pollinations error body:", await freeRes.text());
      return NextResponse.json({ error: "AI service unavailable." }, { status: 502 });
    }
    const freeReply = (await freeRes.text()).trim();
    return NextResponse.json({ reply: freeReply });
  } catch (err) {
    console.error("Chat API error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to process chat request." },
      { status: 500 }
    );
  }
}
