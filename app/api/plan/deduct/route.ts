import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getSessionUser } from "@/app/lib/auth";
import { getUsersCollection } from "@/app/lib/mongoModels";
import { getPlanConfig } from "@/app/lib/plans";

const deductSchema = z.object({
  characters: z.number().int().min(0),
});

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = deductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid character count." }, { status: 400 });
    }

    const users = await getUsersCollection();
    const user = await users.findOne({ _id: new ObjectId(session.userId) });
    if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });

    const config = getPlanConfig(user.plan);
    const currentBalance = typeof user.balanceInr === "number" ? user.balanceInr : 1500;
    const chars = parsed.data.characters;
    const cost = chars > 0 ? Math.max(1, Math.ceil(chars * config.perCharInr)) : 0;
    const newBalance = Math.max(0, currentBalance - cost);

    const billEntry =
      cost > 0
        ? {
            id: Date.now().toString(),
            plan: `Translation (${chars} chars • ${config.name})`,
            amountInr: cost,
            date: new Date(),
            status: "paid" as const,
          }
        : null;

    await users.updateOne(
      { _id: user._id },
      {
        $set: { balanceInr: newBalance, updatedAt: new Date() },
        ...(billEntry
          ? { $push: { billingHistory: { $each: [billEntry], $slice: -20 } } as never }
          : {}),
      }
    );

    return NextResponse.json({ ok: true, deductedInr: cost, balanceInr: newBalance });
  } catch (err) {
    console.error("Deduct error:", err);
    return NextResponse.json({ error: "Failed to deduct balance." }, { status: 500 });
  }
}
