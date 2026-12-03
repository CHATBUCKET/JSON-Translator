import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import {
  ACCESS_COOKIE,
  getSessionUser,
  hashPassword,
  REFRESH_COOKIE,
  signAccessToken,
  signRefreshToken,
  verifyPassword,
} from "@/app/lib/auth";
import { getUsersCollection } from "@/app/lib/mongoModels";

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
    avatarUrl: z.string().trim().max(500000).optional(),
    currentPassword: z.string().optional(),
    newPassword: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.newPassword && data.newPassword.length > 0) {
        return data.newPassword.length >= 6 && Boolean(data.currentPassword);
      }
      return true;
    },
    {
      message: "Current password is required and new password must be at least 6 characters.",
      path: ["newPassword"],
    }
  );

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const users = await getUsersCollection();
    const user = await users.findOne({ _id: new ObjectId(session.userId) });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      profile: {
        id: user._id?.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl || "",
        loginHistory: (user.loginHistory || []).slice().reverse(),
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    console.error("Profile GET error:", err);
    return NextResponse.json({ error: "Failed to load profile." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input." },
        { status: 400 }
      );
    }

    const users = await getUsersCollection();
    const user = await users.findOne({ _id: new ObjectId(session.userId) });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const updateFields: Record<string, unknown> = {
      name: parsed.data.name,
      updatedAt: new Date(),
    };

    if (parsed.data.avatarUrl !== undefined) {
      updateFields.avatarUrl = parsed.data.avatarUrl;
    }

    if (parsed.data.newPassword && parsed.data.currentPassword) {
      const valid = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
      if (!valid) {
        return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
      }
      updateFields.passwordHash = await hashPassword(parsed.data.newPassword);
    }

    await users.updateOne({ _id: user._id }, { $set: updateFields });

    const sessionUser = {
      userId: session.userId,
      email: user.email,
      name: parsed.data.name,
      role: user.role,
    };
    const accessToken = await signAccessToken(sessionUser);
    const refreshToken = await signRefreshToken(sessionUser);

    const res = NextResponse.json({
      ok: true,
      name: parsed.data.name,
      avatarUrl: parsed.data.avatarUrl ?? user.avatarUrl ?? "",
    });
    res.cookies.set(ACCESS_COOKIE, accessToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 15,
    });
    res.cookies.set(REFRESH_COOKIE, refreshToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    console.error("Profile PATCH error:", err);
    return NextResponse.json({ error: "Failed to update profile." }, { status: 500 });
  }
}
