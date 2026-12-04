import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getSessionUser } from "@/app/lib/auth";
import { getUsersCollection } from "@/app/lib/mongoModels";
import { getDb } from "@/app/lib/mongodb";
import { getNextMonthResetDate, getPlanConfig } from "@/app/lib/plans";

const planSchema = z.object({
  plan: z.enum(["starter", "pro", "team"]),
});

export async function GET() {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const users = await getUsersCollection();
    const user = await users.findOne({ _id: new ObjectId(session.userId) });
    const config = getPlanConfig(user?.plan);

    let monthlyCharsUsed = user?.monthlyCharsUsed ?? 0;
    let usageResetDate = user?.usageResetDate ? new Date(user.usageResetDate) : getNextMonthResetDate();

    if (user && (!user.usageResetDate || new Date() >= usageResetDate)) {
      monthlyCharsUsed = 0;
      usageResetDate = getNextMonthResetDate();
      await users.updateOne(
        { _id: user._id },
        { $set: { monthlyCharsUsed: 0, usageResetDate } }
      );
    }

    const db = await getDb();
    const settingsDoc = await db.collection("user_settings").findOne({ userId: session.userId });
    const hasByokKey = Boolean(settingsDoc?.byokApiKeyEncrypted);

    return NextResponse.json({
      plan: config.id,
      limits: config,
      monthlyCharsUsed,
      monthlyCharLimit: config.monthlyCharLimit,
      usageResetDate,
      hasByokKey,
      billingHistory: (user?.billingHistory || []).slice().reverse(),
    });
  } catch (err) {
    console.error("Plan GET error:", err);
    return NextResponse.json({ error: "Failed to load plan." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = planSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid plan selected." }, { status: 400 });
    }

    const users = await getUsersCollection();
    const user = await users.findOne({ _id: new ObjectId(session.userId) });
    if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });

    const config = getPlanConfig(parsed.data.plan);
    await users.updateOne(
      { _id: user._id },
      { $set: { plan: parsed.data.plan, updatedAt: new Date() } }
    );

    return NextResponse.json({
      ok: true,
      plan: config.id,
      limits: config,
      monthlyCharsUsed: user.monthlyCharsUsed ?? 0,
      monthlyCharLimit: config.monthlyCharLimit,
      usageResetDate: user.usageResetDate ?? getNextMonthResetDate(),
      billingHistory: (user.billingHistory || []).slice().reverse(),
    });
  } catch (err) {
    console.error("Plan POST error:", err);
    return NextResponse.json({ error: "Failed to update plan." }, { status: 500 });
  }
}
