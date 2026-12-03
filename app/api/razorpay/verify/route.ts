import { NextResponse } from "next/server";
import crypto from "crypto";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getSessionUser } from "@/app/lib/auth";
import { getUsersCollection } from "@/app/lib/mongoModels";
import { getPlanConfig } from "@/app/lib/plans";

const verifySchema = z.object({
  plan: z.enum(["pro", "team"]).optional(),
  amountInr: z.number().int().min(100).max(50000).optional(),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return NextResponse.json({ error: "Razorpay secret not configured." }, { status: 500 });
  }

  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payment verification payload." }, { status: 400 });
    }

    const { plan, amountInr, razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      parsed.data;
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return NextResponse.json({ error: "Invalid payment signature." }, { status: 400 });
    }

    const users = await getUsersCollection();
    const user = await users.findOne({ _id: new ObjectId(session.userId) });
    if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });

    if (amountInr) {
      const currentBalance = typeof user.balanceInr === "number" ? user.balanceInr : 1500;
      const newBalance = currentBalance + amountInr;
      const billEntry = {
        id: razorpay_payment_id,
        plan: "Wallet Top-Up",
        amountInr,
        date: new Date(),
        status: "paid" as const,
      };
      await users.updateOne(
        { _id: user._id },
        {
          $set: { balanceInr: newBalance, updatedAt: new Date() },
          $push: { billingHistory: { $each: [billEntry], $slice: -20 } } as never,
        }
      );
      return NextResponse.json({ ok: true, balanceInr: newBalance });
    }

    if (plan) {
      const config = getPlanConfig(plan);
      const billEntry = {
        id: razorpay_payment_id,
        plan: `${config.name} Upgrade`,
        amountInr: config.priceInr,
        date: new Date(),
        status: "paid" as const,
      };
      await users.updateOne(
        { _id: user._id },
        {
          $set: { plan, updatedAt: new Date() },
          $push: { billingHistory: { $each: [billEntry], $slice: -20 } } as never,
        }
      );
      return NextResponse.json({ ok: true, plan, limits: config });
    }

    return NextResponse.json({ error: "Missing plan or amountInr." }, { status: 400 });
  } catch (err) {
    console.error("Razorpay verify error:", err);
    return NextResponse.json({ error: "Payment verification failed." }, { status: 500 });
  }
}
