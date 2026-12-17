-- ============================================================
-- Stripe Connect — migration for an EXISTING marketplace database
-- Run this in: Supabase Dashboard → SQL Editor → New query → Run
-- Safe to run more than once (uses IF NOT EXISTS / DROP POLICY IF EXISTS).
-- ============================================================

-- 1. Listings get a status so the webhook can mark items "sold".
ALTER TABLE listings
  ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'active';

-- 2. Sellers: maps a seller email to their Stripe connected account.
CREATE TABLE IF NOT EXISTS sellers (
  email VARCHAR(255) PRIMARY KEY,
  stripe_account_id VARCHAR(255) NOT NULL,
  charges_enabled BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Orders: one row per checkout, confirmed by the Stripe webhook.
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID REFERENCES listings(id) ON DELETE SET NULL,
  seller_email VARCHAR(255) NOT NULL,
  seller_account_id VARCHAR(255) NOT NULL,
  buyer_email VARCHAR(255),
  amount INTEGER NOT NULL,            -- total, in cents
  platform_fee INTEGER NOT NULL,      -- platform fee kept by the marketplace, in cents
  currency VARCHAR(10) NOT NULL DEFAULT 'usd',
  stripe_session_id VARCHAR(255) UNIQUE NOT NULL,
  stripe_payment_intent VARCHAR(255),
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_session ON orders(stripe_session_id);
CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status);

-- 4. Row Level Security.
--    The browser (publishable/anon key) may READ seller status so the "Buy Now"
--    button can appear, but may NOT write. Orders are not readable by the
--    browser. ALL writes go through the server with the service role key, which
--    bypasses RLS.
ALTER TABLE sellers ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON sellers TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can view sellers" ON sellers;
CREATE POLICY "Anyone can view sellers" ON sellers FOR SELECT USING (true);

-- Keep updated_at fresh on sellers (reuses the function created in schema.sql).
DROP TRIGGER IF EXISTS update_sellers_updated_at ON sellers;
CREATE TRIGGER update_sellers_updated_at BEFORE UPDATE ON sellers
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 5. Make sure the service role (used by the server with the secret key) can
--    actually touch these tables. On some projects service_role is missing the
--    default table grants, which makes every server-side write fail with
--    "permission denied". service_role has BYPASSRLS, so these GRANTs are all it
--    needs for trusted server writes. This does NOT affect the browser, which
--    uses the publishable/anon key and is still governed by RLS.
GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;
