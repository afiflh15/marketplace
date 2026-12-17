# Mini Marketplace

A tiny Facebook-Marketplace-style app: anyone can post an item (photo, title,
description, price, email, category) and anyone can browse, filter by category,
open an item's page, and message the seller — **no login required**.

Sellers can **Connect with Stripe** to get paid, and buyers can **Buy Now** with
Stripe Checkout. Payments run as **direct charges** on the seller's connected
account, the marketplace keeps a **10% platform fee**, and a Stripe **webhook**
confirms the payment, records the order, and marks the listing **Sold**.
Everything runs in **Stripe test mode** — no real money moves.

Built with **Next.js (App Router) + React** on the front end and **Supabase**
(Postgres + Storage) on the back end, plus **Stripe Connect**.

## Pages

| Route             | What it does                                            |
| ----------------- | ------------------------------------------------------- |
| `/`               | Browse all listings, filter by category tabs, search    |
| `/create`         | Create a listing (photo upload + details)               |
| `/listing/[id]`   | Listing detail + **Buy Now** + **Message Seller**       |
| `/sell`           | Seller onboarding — **Connect with Stripe**             |
| `/success`        | Order confirmation after a successful payment           |

## 1. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste the contents of
   [`supabase/schema.sql`](supabase/schema.sql), and **Run** (fresh project).
   If you already ran the old schema, run
   [`supabase/stripe-migration.sql`](supabase/stripe-migration.sql) instead — it
   adds the `sellers` and `orders` tables and the `listings.status` column
   without touching your existing data.
3. Open **Project Settings → API Keys** and copy the **Project URL**, the
   **publishable** (or **anon**) key, and the **service_role** (secret) key.

## 2. Set up Stripe (sandbox / test mode)

1. Create a free account at
   [dashboard.stripe.com/register](https://dashboard.stripe.com/register),
   verify your email, skip the welcome questions, and click **Go to sandbox**.
2. **Turn on Connect:** sidebar **More → Connect → Get started**, keep
   **"Your merchants collect payments directly"**, and **Continue**.
3. Copy your test keys from **Developers → API keys** (`pk_test_…`, `sk_test_…`).

## 3. Configure environment variables

Copy the example file and fill in your values:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SERVICE_ROLE_KEY=your-service-role-secret

NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...        # from step 5
```

The `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET`
are **secrets** — they are only used server-side and must never be exposed to the
browser or committed to Git.

## 4. Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). To test webhooks locally,
install the Stripe CLI and run:

```bash
stripe listen --api-key YOUR_SECRET_KEY \
  --forward-connect-to localhost:3000/api/stripe/webhook
```

It prints a temporary `whsec_…` to use as `STRIPE_WEBHOOK_SECRET` while it runs.

## 5. Deploy to Vercel + register the webhook

1. Push this repo to GitHub and import it at
   [vercel.com/new](https://vercel.com/new).
2. Add **all** the environment variables above in the Vercel project settings,
   then deploy. Note your **production** URL (not a preview URL — preview URLs
   are login-protected, so Stripe can't reach them).
3. Register the webhook once, with your production URL:

   ```bash
   node --env-file=.env.local scripts/create-webhook.mjs https://YOUR-APP.vercel.app
   ```

   Copy the printed `whsec_…` into `STRIPE_WEBHOOK_SECRET` (both `.env.local` and
   Vercel), then **redeploy**.

## How it works

- **No auth.** Sellers and buyers are identified by email. Public reads/inserts
  use Supabase's publishable/anon key (governed by RLS). Trusted writes (saving
  connected accounts, recording orders, marking listings sold) run server-side
  with the **service role** key.
- **Seller onboarding** (`/sell`) creates a Stripe **Standard** connected account
  (`stripe.accounts.create({ type: "standard", email })`) and redirects to
  Stripe's hosted onboarding. The connected account id is stored in `sellers`.
- **Buy Now** appears only for listings whose seller is onboarded. It creates a
  Checkout Session as a **direct charge** on the seller's connected account with
  a 10% `application_fee_amount`.
- **Webhook** (`/api/stripe/webhook`, `connect: true`) verifies the signature and
  handles `checkout.session.completed` (record the order, mark the listing Sold)
  and `account.updated` (update the seller's `charges_enabled`).

## Testing the payment flow

1. Go to `/sell`, enter a seller email (one you used on a listing), click
   **Connect with Stripe**, and finish onboarding with Stripe's test data.
2. Open one of that seller's listings — it now shows **Buy Now**.
3. Click **Buy Now** and pay with test card `4242 4242 4242 4242` (any future
   expiry, any CVC, any ZIP).
4. You land on `/success`; the order is saved in `orders` and the listing shows
   **Sold**.

## Tech

- Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4
- Supabase (`@supabase/supabase-js`) · Stripe Connect (`stripe`)
