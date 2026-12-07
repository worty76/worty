import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const LANG_COOKIE = "worty-lang";

/**
 * Sets a lightweight initial language cookie for first-time visitors using
 * hosting GeoIP headers (Vercel `x-vercel-ip-country` or Cloudflare `cf-ipcountry`)
 * and `Accept-Language`. Never overrides a visitor's existing cookie.
 */
export function middleware(request: NextRequest) {
  if (request.cookies.get(LANG_COOKIE)) {
    return NextResponse.next();
  }

  const country = (
    request.headers.get("x-vercel-ip-country") ||
    request.headers.get("cf-ipcountry") ||
    ""
  ).toUpperCase();

  const acceptLang = (request.headers.get("accept-language") || "").toLowerCase();
  const prefersViHeader = acceptLang.startsWith("vi") || acceptLang.includes(",vi");

  let detected: "vi" | "en" | null = null;
  if (country === "VN" || prefersViHeader) {
    detected = "vi";
  } else if (country) {
    detected = "en";
  }

  const response = NextResponse.next();
  if (detected) {
    response.cookies.set(LANG_COOKIE, detected, {
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
      sameSite: "lax",
    });
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|feed.xml|admin|.*\\..*).*)",
  ],
};
