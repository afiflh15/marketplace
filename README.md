# Mini Marketplace

A tiny Facebook-Marketplace-style app: anyone can post an item (photo, title,
description, price, email, category) and anyone can browse, filter by category,
open an item's page, and message the seller — **no login required**.

Built with **Next.js (App Router) + React** on the front end and **Supabase**
(Postgres + Storage) on the back end.

## Pages

| Route             | What it does                                            |
| ----------------- | ------------------------------------------------------- |
| `/`               | Browse all listings, filter by category tabs, search    |
| `/create`         | Create a listing (photo upload + details)               |
| `/listing/[id]`   | Listing detail + **Message Seller** form                |

## 1. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste the contents of
   [`supabase/schema.sql`](supabase/schema.sql), and **Run**. This creates the
   `listings` and `messages` tables, the public `listing-images` storage bucket,
   indexes, and Row Level Security policies.
3. Open **Project Settings → API** and copy the **Project URL** and the
   **anon public** key.

## 2. Configure environment variables

Copy the example file and fill in your values:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
```

## 3. Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## 4. Deploy to Vercel

1. Push this repo to GitHub.
2. Import it at [vercel.com/new](https://vercel.com/new).
3. Add the two environment variables (`NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`) in the Vercel project settings — they are
   read at build time, so set them **before** deploying.
4. Deploy and share the public URL.

## How it works

- **No auth.** Reads and inserts run through Supabase's anon key, which is safe
  because the RLS policies in `schema.sql` only allow public `SELECT`/`INSERT`
  (and self-serve `UPDATE`).
- **Images** are uploaded to the public `listing-images` Storage bucket; the
  public URL is stored on the listing row.
- **Message Seller** inserts a row into the `messages` table (buyer email,
  seller email, message, listing id). Sending a real email is left as a bonus.

## Tech

- Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4
- Supabase (`@supabase/supabase-js`)
