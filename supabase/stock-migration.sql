-- ============================================================
-- Stock / quantity — migration for an EXISTING database
-- Run in: Supabase Dashboard → SQL Editor → New query → Run
-- Safe to run more than once.
-- ============================================================

-- 1. Add a stock column (how many units are available).
ALTER TABLE listings
  ADD COLUMN IF NOT EXISTS stock INTEGER NOT NULL DEFAULT 1;

-- 2. Keep already-sold listings consistent: stock 0.
UPDATE listings SET stock = 0 WHERE status = 'sold';

-- 3. Atomic decrement used by the Stripe webhook after a purchase.
--    Lowers stock by one and flips the listing to "sold" when it hits zero.
CREATE OR REPLACE FUNCTION public.decrement_listing_stock(p_listing_id UUID)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE listings
     SET stock  = GREATEST(stock - 1, 0),
         status = CASE WHEN stock - 1 <= 0 THEN 'sold' ELSE 'active' END
   WHERE id = p_listing_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.decrement_listing_stock(UUID) TO service_role;
