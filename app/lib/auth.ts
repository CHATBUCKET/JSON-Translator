import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export type UserRole = "user" | "admin";

export type SessionUser = {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
};

export const ACCESS_COOKIE = "jts_access";
export const REFRESH_COOKIE = "jts_refresh";

function getAccessSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET || "dev-access-secret-change-in-production";
  return new TextEncoder().encode(secret);
}

function getRefreshSecret(): Uint8Array {
  const secret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET || "dev-refresh-secret-change-in-production";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signAccessToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    userId: user.userId,
    email: user.email,
    name: user.name,
    role: user.role,
    type: "access",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(getAccessSecret());
}

export async function signRefreshToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    userId: user.userId,
    email: user.email,
    name: user.name,
    role: user.role,
    type: "refresh",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getRefreshSecret());
}

function extractUser(payload: Record<string, unknown>): SessionUser | null {
  if (
    typeof payload.userId === "string" &&
    typeof payload.email === "string" &&
    typeof payload.name === "string" &&
    (payload.role === "user" || payload.role === "admin")
  ) {
    return {
      userId: payload.userId,
      email: payload.email,
      name: payload.name,
      role: payload.role,
    };
  }
  return null;
}

export async function verifyAccessToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getAccessSecret());
    return extractUser(payload as Record<string, unknown>);
  } catch {
    return null;
  }
}

export async function verifyRefreshToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getRefreshSecret());
    return extractUser(payload as Record<string, unknown>);
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value;
  if (accessToken) {
    const user = await verifyAccessToken(accessToken);
    if (user) return user;
  }
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;
  if (refreshToken) {
    return verifyRefreshToken(refreshToken);
  }
  return null;
}
