import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/app/lib/auth";
import { checkRateLimit } from "@/app/lib/rateLimit";

const translateProxySchema = z.object({
  text: z.string().min(1),
  targetLang: z.string().min(2).max(15),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`translate:${user.userId}`, 120, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please slow down." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = translateProxySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid translation request" }, { status: 400 });
    }

    const { text, targetLang } = parsed.data;
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
        targetLang
      )}&dt=t&q=${encodeURIComponent(text)}`
    );

    if (!res.ok) {
      return NextResponse.json({ error: `Provider HTTP ${res.status}` }, { status: res.status });
    }

    const data = await res.json();
    const translated = Array.isArray(data?.[0])
      ? data[0]
          .map((part: unknown[]) => (typeof part?.[0] === "string" ? part[0] : ""))
          .join("")
      : text;

    return NextResponse.json({ translated: translated || text });
  } catch (err) {
    console.error("Translate proxy error:", err);
    return NextResponse.json({ error: "Translation failed" }, { status: 500 });
  }
}
