import { NextResponse, type NextRequest } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { updateSession } from "./lib/supabase/middleware";

// Create the intl middleware
const intlMiddleware = createIntlMiddleware(routing);

// Returns true only when the value decodes as a JWT whose exp has passed.
// Non-JWT bearer values (e.g. the Vercel cron secret) must pass through.
function isExpiredJwt(token: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    const payload = JSON.parse(
      atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"))
    );
    if (typeof payload.exp !== "number") return false;
    return payload.exp <= Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  // API requests: the mobile app authenticates with a Bearer JWT. An expired
  // token must produce a 401 here — if it reaches Supabase, PostgREST rejects
  // the query and the route surfaces a 500, which the app's token-refresh
  // interceptor (401-only) never recovers from.
  if (request.nextUrl.pathname.startsWith("/api")) {
    const authHeader = request.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.slice("Bearer ".length);
      if (isExpiredJwt(token)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }
    return NextResponse.next();
  }

  // First, handle the Supabase session
  const supabaseResponse = await updateSession(request);

  // If updateSession returned a redirect, use that
  if (supabaseResponse.headers.get("location")) {
    return supabaseResponse;
  }

  // Then handle internationalization
  const intlResponse = intlMiddleware(request);

  // Copy Supabase cookies to the intl response
  supabaseResponse.cookies.getAll().forEach((cookie) => {
    intlResponse.cookies.set(cookie.name, cookie.value, {
      ...cookie,
    });
  });

  return intlResponse;
}

export const config = {
  // Match all pathnames except for
  // - /auth (Auth routes like activation - outside i18n)
  // - /_next (Next.js internals)
  // - /_vercel (Vercel internals)
  // - /.*\..* (files with extensions, e.g. favicon.ico)
  // /api IS matched: expired mobile Bearer JWTs get an early 401 (see above).
  matcher: ["/api/:path*", "/((?!api|auth|_next|_vercel|.*\\..*).*)"],
};
