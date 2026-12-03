import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/app/lib/auth";
import { getPlanConfig } from "@/app/lib/plans";

const orderSchema = z.union([
  z.object({ plan: z.enum(["pro", "team"]) }),
  z.object({ amountInr: z.number().int().min(100).max(50000) }),
]);

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return NextResponse.json(
      { error: "Razorpay keys are not configured in .env.local." },
      { status: 500 }
    );
  }

  try {
    const body = await req.json();
    const parsed = orderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid order request." }, { status: 400 });
    }

    const amountInr =
      "plan" in parsed.data ? getPlanConfig(parsed.data.plan).priceInr : parsed.data.amountInr;

    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountInr * 100,
        currency: "INR",
        receipt: `rcpt_${session.userId.slice(-6)}_${Date.now()}`,
      }),
    });

    const order = await rzpRes.json();
    if (!rzpRes.ok) {
      return NextResponse.json(
        { error: order?.error?.description || "Failed to create Razorpay order." },
        { status: 400 }
      );
    }

    return NextResponse.json({ order, keyId });
  } catch (err) {
    console.error("Razorpay order error:", err);
    return NextResponse.json({ error: "Order creation failed." }, { status: 500 });
  }
}
