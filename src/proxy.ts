import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

/**
 * Edge proxy (Next 16 successor of middleware): cheap session gate for pages.
 * - Unauthenticated users are redirected to /login (except /login and /register).
 * - Signed-in users are bounced away from auth pages.
 * - /admin requires the ADMIN role from the JWT.
 *
 * Disabled-user enforcement additionally happens server-side on every page
 * and API (see lib/permissions.ts), since the edge cannot read the database.
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const token = await getToken({ req, secret: process.env.AUTH_SECRET });
  const isAuthPage = pathname === "/login" || pathname === "/register";

  if (!token) {
    if (isAuthPage) return NextResponse.next();
    const loginUrl = new URL("/login", req.url);
    if (pathname !== "/") loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthPage) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  if (pathname.startsWith("/admin") && token.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/?error=forbidden", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Everything except APIs, Next internals and static files.
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|webmanifest)).*)",
  ],
};
