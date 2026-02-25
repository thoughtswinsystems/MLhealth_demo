/* This JavaScript code snippet is setting up middleware for handling authentication in a Next.js
application. Here's a breakdown of what it does: */
import { NextResponse } from "next/server";
import { constants } from "@/lib/constants";
import Cookies from "universal-cookie";
import { getJwtToken } from "@/api/login";

const unprotectedRoutes = [
  "/login",
  "/forgot-password",
  "/reset-password",
  "/sucsses-page",
  "/authenticator-setup",
];

export const config = {
  matcher: ["/((?!api|_next|static).*)"],
};

export async function middleware(request) {
  const { pathname, searchParams } = request.nextUrl;
  const token = request.cookies.get(constants.AUTH_TOKEN);
  let jwtToken = request.cookies.get(constants.JWT_TOKEN);
  const isAuthenticated = !!token;
  const res = NextResponse.next();
  
  // Enhanced debug logging for production
  console.log('=== MIDDLEWARE EXECUTING ===');
  console.log('Middleware Debug:', {
    pathname,
    isAuthenticated,
    hasToken: !!token,
    tokenValue: token?.value ? 'exists' : 'missing',
    userAgent: request.headers.get('user-agent'),
    method: request.method
  });
  
  // Allow access to unprotected routes
  if (isAuthenticated && (!jwtToken || jwtToken.value === "")) {
    // jwtToken = await getJwtToken(token.value);
    // res.cookies.set(constants.JWT_TOKEN, jwtToken);
  }

  if (unprotectedRoutes.some((route) => pathname.startsWith(route))) {
    if (!isAuthenticated) {
      return NextResponse.next();
    } else {
      // Redirect authenticated users to workspace page
      const workspaceUrl = request.nextUrl.clone();
      workspaceUrl.pathname = "/workspace";
      console.log('Redirecting authenticated user to:', workspaceUrl.pathname);
      return NextResponse.redirect(workspaceUrl);
    }
  }

  // Redirect unauthenticated users to the login page
  if (!isAuthenticated) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    console.log('Redirecting unauthenticated user from', pathname, 'to /login');
    return NextResponse.redirect(loginUrl);
  }

  // Allow authenticated users to access any route
  return res;
}
