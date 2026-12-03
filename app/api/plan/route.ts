import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getSessionUser } from "@/app/lib/auth";
import { getUsersCollection } from "@/app/lib/mongoModels";
import { getPlanConfig } from "@/app/lib/plans";

const planSchema = z.object({
  plan: z.enum(["starter", "pro", "team"]),
});

const topupSchema = z.object({
  addBalanceInr: z.number().int().min(100).max(50000),
});

export async function GET() {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const users = await getUsersCollection();
    const user = await users.findOne({ _id: new ObjectId(session.userId) });
    const config = getPlanConfig(user?.plan);
    const balanceInr = typeof user?.balanceInr === "number" ? user.balanceInr : 1500;
    const billingHistory = (user?.billingHistory || []).slice().reverse();
    return NextResponse.json({ plan: config.id, limits: config, balanceInr, billingHistory });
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

    // Upgrade plan without deducting from remaining balanceInr
    await users.updateOne(
      { _id: user._id },
      {
        $set: { plan: parsed.data.plan, updatedAt: new Date() },
      }
    );

    const updated = await users.findOne({ _id: user._id });
    const currentBalance = typeof updated?.balanceInr === "number" ? updated.balanceInr : 1500;
    return NextResponse.json({
      ok: true,
      plan: config.id,
      limits: config,
      balanceInr: currentBalance,
      billingHistory: (updated?.billingHistory || []).slice().reverse(),
    });
  } catch (err) {
    console.error("Plan POST error:", err);
    return NextResponse.json({ error: "Failed to update plan." }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = topupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter a valid INR amount (₹100 - ₹50,000)." }, { status: 400 });
    }

    const users = await getUsersCollection();
    const user = await users.findOne({ _id: new ObjectId(session.userId) });
    if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });

    const currentBalance = typeof user.balanceInr === "number" ? user.balanceInr : 1500;
    const newBalance = currentBalance + parsed.data.addBalanceInr;

    await users.updateOne(
      { _id: user._id },
      { $set: { balanceInr: newBalance, updatedAt: new Date() } }
    );

    return NextResponse.json({ ok: true, balanceInr: newBalance });
  } catch (err) {
    console.error("Plan PUT error:", err);
    return NextResponse.json({ error: "Failed to add balance." }, { status: 500 });
  }
}
