import type { NextRequest } from "next/server";

// Work out the app's public origin for building Stripe redirect URLs. Prefers
// an explicit NEXT_PUBLIC_SITE_URL, then falls back to the request headers so
// it works both locally and on Vercel without extra configuration.
export function getBaseUrl(req: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");

  const origin = req.headers.get("origin");
  if (origin) return origin.replace(/\/$/, "");

  const host = req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}
