// Registers a Stripe Connect webhook endpoint for this app.
//
// Run it ONCE, after your app is deployed, with your PRODUCTION Vercel URL
// (not a preview URL — preview URLs are login-protected and Stripe can't reach
// them):
//
//   node --env-file=.env.local scripts/create-webhook.mjs https://YOUR-APP.vercel.app
//
// It prints a `whsec_...` signing secret. Stripe only shows it once — copy it
// into .env.local and Vercel as STRIPE_WEBHOOK_SECRET, then redeploy.

import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const appUrl = process.argv[2] || process.env.NEXT_PUBLIC_SITE_URL;

if (!process.env.STRIPE_SECRET_KEY) {
  console.error("Missing STRIPE_SECRET_KEY. Run with: node --env-file=.env.local scripts/create-webhook.mjs <url>");
  process.exit(1);
}

if (!appUrl) {
  console.error("Usage: node --env-file=.env.local scripts/create-webhook.mjs https://YOUR-APP.vercel.app");
  process.exit(1);
}

const url = `${appUrl.replace(/\/$/, "")}/api/stripe/webhook`;

const endpoint = await stripe.webhookEndpoints.create({
  url,
  // Our payments are DIRECT CHARGES on the seller's connected account, so the
  // events come from connected accounts — only a Connect endpoint receives them.
  connect: true,
  enabled_events: ["checkout.session.completed", "account.updated"],
});

console.log("✓ Webhook endpoint created at:", endpoint.url);
console.log("");
console.log("Signing secret (shown only once):");
console.log(endpoint.secret);
console.log("");
console.log("Add it to .env.local and Vercel as STRIPE_WEBHOOK_SECRET, then redeploy.");
