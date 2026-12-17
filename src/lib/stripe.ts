import Stripe from "stripe";

// Server-only Stripe client. This module must never be imported into a client
// component, because it reads the secret key.
//
// The client is created lazily (on first use) rather than at import time, so a
// missing key fails a request — not the build or an unrelated page render.
let client: Stripe | null = null;

export function getStripe(): Stripe {
  if (client) return client;

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error(
      "Missing STRIPE_SECRET_KEY. Add your Stripe test secret key (sk_test_...) to .env.local and to your Vercel environment variables."
    );
  }

  client = new Stripe(secretKey);
  return client;
}

// The marketplace keeps this percentage of every sale as a platform fee; the
// rest is routed to the seller's connected account.
export const PLATFORM_FEE_PERCENT = 10;

// Stripe works in the smallest currency unit (cents for USD). Given a total in
// cents, return the platform fee in cents.
export function platformFeeInCents(totalInCents: number): number {
  return Math.round((totalInCents * PLATFORM_FEE_PERCENT) / 100);
}
