import { NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest): Promise<NextResponse> {
  if (request.method === "GET" || request.method === "HEAD") {
    const response = NextResponse.next();
    const token = request.cookies.get("session")?.value ?? null;
    if (token !== null) {
      response.cookies.set("session", token, {
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
        sameSite: "lax",
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
      });
    }
    return response;
  }

  // The bot proves itself with a token and no cookie, so another site cannot forge its requests.
  if (request.nextUrl.pathname.startsWith("/api/bot/")) return NextResponse.next();

  const origin = request.headers.get("Origin");
  // An assistant is not a browser and sends no `Origin`. The address reads no cookie either. A page
  // of another site does send one, and is refused below.
  if (origin === null && request.nextUrl.pathname === "/mcp") return NextResponse.next();

  const host = request.headers.get("Host");
  if (!origin || !host) {
    return new NextResponse(null, { status: 403 });
  }
  try {
    if (new URL(origin).host !== host) {
      return new NextResponse(null, { status: 403 });
    }
  } catch {
    return new NextResponse(null, { status: 403 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
