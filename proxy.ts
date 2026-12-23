// proxy.ts
// Protect private application routes and keep account/private pages out of search indexes.
import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

function noIndex(response: NextResponse) {
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  return response;
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // If a token cookie exists, leave the public homepage immediately.
  // The dashboard route below still verifies the JWT signature before allowing access;
  // full account/device/token-version checks remain in the authenticated app/API layer.
  if (pathname === "/") {
    const token = req.cookies.get("token")?.value;
    if (!token) return NextResponse.next();

    const url = req.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return noIndex(NextResponse.redirect(url));
  }

  const isAuthPage = pathname === "/auth" || pathname.startsWith("/auth/");
  if (isAuthPage) return noIndex(NextResponse.next());

  const isDashboardPage = pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");
  if (!isDashboardPage && !isAdminPage) return NextResponse.next();

  const token = req.cookies.get("token")?.value;
  if (!token) {
    const url = req.nextUrl.clone();
    url.pathname = "/auth/login";
    return noIndex(NextResponse.redirect(url));
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
    const { payload } = await jwtVerify(token, secret);
    const role = payload.role as string | undefined;
    if (isAdminPage && role !== "admin") {
      const url = req.nextUrl.clone();
      url.pathname = "/dashboard";
      return noIndex(NextResponse.redirect(url));
    }
    return noIndex(NextResponse.next());
  } catch {
    const url = req.nextUrl.clone();
    url.pathname = "/auth/login";
    const response = noIndex(NextResponse.redirect(url));
    response.cookies.set("token", "", { httpOnly: true, secure: true, sameSite: "strict", maxAge: 0, path: "/" });
    return response;
  }
}

export const config = {
  matcher: ["/", "/auth/:path*", "/dashboard/:path*", "/admin/:path*"],
};
