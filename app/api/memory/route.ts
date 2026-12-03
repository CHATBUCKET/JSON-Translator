import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/app/lib/auth";
import { getDb } from "@/app/lib/mongodb";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = await getDb();
    const docs = await db
      .collection("user_memory")
      .find({ userId: user.userId })
      .sort({ updatedAt: -1 })
      .limit(500)
      .toArray();

    const entries = docs.map((d) => ({
      id: String(d.entryId),
      sourceLang: String(d.sourceLang || "auto"),
      targetLang: String(d.targetLang),
      sourceText: String(d.sourceText),
      translatedText: String(d.translatedText),
      updatedAt: Number(d.updatedAt || Date.now()),
    }));

    return NextResponse.json({ entries });
  } catch (err) {
    console.error("Memory GET error:", err);
    return NextResponse.json({ error: "Failed to load memory." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const db = await getDb();
    await db.collection("user_memory").updateOne(
      { userId: user.userId, entryId: String(body.id) },
      {
        $set: {
          userId: user.userId,
          entryId: String(body.id),
          sourceLang: String(body.sourceLang || "auto"),
          targetLang: String(body.targetLang),
          sourceText: String(body.sourceText),
          translatedText: String(body.translatedText),
          updatedAt: Number(body.updatedAt || Date.now()),
        },
      },
      { upsert: true }
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Memory POST error:", err);
    return NextResponse.json({ error: "Failed to save memory." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = await getDb();
    const all = req.nextUrl.searchParams.get("all");
    const id = req.nextUrl.searchParams.get("id");

    if (all === "true") {
      await db.collection("user_memory").deleteMany({ userId: user.userId });
      return NextResponse.json({ ok: true });
    }
    if (id) {
      await db.collection("user_memory").deleteOne({ userId: user.userId, entryId: id });
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  } catch (err) {
    console.error("Memory DELETE error:", err);
    return NextResponse.json({ error: "Failed to delete memory." }, { status: 500 });
  }
}
