import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getSessionUser } from "@/app/lib/auth";
import { getUserProjectsCollection, getUsersCollection } from "@/app/lib/mongoModels";
import { getPlanConfig } from "@/app/lib/plans";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const col = await getUserProjectsCollection();
    const docs = await col
      .find({ userId: user.userId })
      .sort({ createdAt: -1 })
      .limit(20)
      .toArray();

    const projects = docs.map((d) => ({
      id: d._id?.toString() || "",
      sourceLang: d.sourceLang,
      targetLang: d.targetLang,
      createdAt: new Date(d.createdAt).toLocaleString(),
      completionPercent: d.completionPercent,
      totalStrings: d.totalStrings,
      sourceData: d.sourceData,
      translatedData: d.translatedData,
    }));

    return NextResponse.json({ projects });
  } catch (err) {
    console.error("Projects GET error:", err);
    return NextResponse.json({ error: "Failed to load projects." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const users = await getUsersCollection();
    const { ObjectId: ObjId } = await import("mongodb");
    const dbUser = await users.findOne({ _id: new ObjId(user.userId) });
    const limits = getPlanConfig(dbUser?.plan);

    const col = await getUserProjectsCollection();
    const existingCount = await col.countDocuments({ userId: user.userId });
    if (existingCount >= limits.maxSavedProjects) {
      return NextResponse.json(
        {
          error: `Your ${limits.name} plan allows up to ${limits.maxSavedProjects} saved projects. Upgrade to Pro Studio for more.`,
          upgradeRequired: true,
        },
        { status: 403 }
      );
    }

    const result = await col.insertOne({
      userId: user.userId,
      fileName: String(body.fileName || "untitled.json"),
      sourceLang: String(body.sourceLang || "auto"),
      targetLang: String(body.targetLang || "en"),
      sourceData: body.sourceData,
      translatedData: body.translatedData,
      completionPercent: Number(body.completionPercent ?? 100),
      totalStrings: Number(body.totalStrings ?? 0),
      createdAt: new Date(),
    });

    return NextResponse.json({ id: result.insertedId.toString() });
  } catch (err) {
    console.error("Projects POST error:", err);
    return NextResponse.json({ error: "Failed to save project." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const col = await getUserProjectsCollection();
    const all = req.nextUrl.searchParams.get("all");
    const id = req.nextUrl.searchParams.get("id");

    if (all === "true") {
      await col.deleteMany({ userId: user.userId });
      return NextResponse.json({ ok: true });
    }
    if (id && ObjectId.isValid(id)) {
      await col.deleteOne({ _id: new ObjectId(id), userId: user.userId });
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  } catch (err) {
    console.error("Projects DELETE error:", err);
    return NextResponse.json({ error: "Failed to delete project." }, { status: 500 });
  }
}
