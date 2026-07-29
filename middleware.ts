export const runtime = "nodejs";


import { auth } from "@/auth";


export default auth((req) => {
  const isLoggedIn = !!req.auth;
  const { pathname } = req.nextUrl;

  const isLoginPage = pathname.startsWith("/login");
  const isApiRoute = pathname.startsWith("/api");
  const isPublicAsset =
    pathname === "/" ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon");

  if (isApiRoute || isPublicAsset) {
    return;
  }

  if (isLoginPage && isLoggedIn) {
    return Response.redirect(new URL("/timesheets", req.nextUrl));
  }

  if (!isLoginPage && !isLoggedIn) {
    return Response.redirect(new URL("/login", req.nextUrl));
  }
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
