import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  homeForRole,
  verifySessionToken,
} from "@/lib/session";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);

  if (pathname === "/" || pathname === "/welcome") {
    const destination = session ? homeForRole(session.role) : "/login";
    return NextResponse.redirect(new URL(destination, request.url));
  }

  if (pathname === "/login") {
    // The page checks the database before bouncing a signed-in user, so a
    // session that was invalidated by a password change still reaches this
    // form instead of looping against the workspace guard.
    return NextResponse.next();
  }

  if (!session) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login);
  }

  // Every signed-in role can reach the password-change screen; the page
  // itself decides who actually needs it. Without this exemption an employee
  // with a temporary password bounces between /me/dashboard and here.
  const isPasswordChange = pathname === "/change-password";

  if (session.role === "employee" && !pathname.startsWith("/me") && !isPasswordChange) {
    return NextResponse.redirect(new URL("/me/dashboard", request.url));
  }

  if (session.role === "hr_admin" && pathname.startsWith("/me")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:png|jpg|jpeg|svg|webp|ico|css|js|woff2?)$).*)",
  ],
};
