import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  signAccessToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "./app/lib/auth";

const AUTH_PAGES = ["/login", "/register", "/forgot-password", "/reset-password"];
const PROTECTED_PAGES = ["/translate", "/profile", "/dashboard", "/billing"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const accessToken = req.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;

  let user = accessToken ? await verifyAccessToken(accessToken) : null;
  let newAccessToken: string | null = null;

  if (!user && refreshToken) {
    user = await verifyRefreshToken(refreshToken);
    if (user) {
      newAccessToken = await signAccessToken(user);
    }
  }

  const isAuthPage = AUTH_PAGES.some((p) => pathname.startsWith(p));
  const isProtectedPage = PROTECTED_PAGES.some((p) => pathname.startsWith(p));

  if (isAuthPage && user) {
    const res = NextResponse.redirect(new URL("/dashboard", req.url));
    if (newAccessToken) {
      res.cookies.set(ACCESS_COOKIE, newAccessToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 15,
      });
    }
    return res;
  }

  if (isProtectedPage && !user) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const res = NextResponse.next();
  if (newAccessToken) {
    res.cookies.set(ACCESS_COOKIE, newAccessToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 15,
    });
  }
  return res;
}

export const config = {
  matcher: [
    "/translate/:path*",
    "/profile/:path*",
    "/dashboard/:path*",
    "/billing/:path*",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
  ],
};
