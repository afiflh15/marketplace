-- ============================================================
-- Mini Marketplace — Supabase schema
-- Run this in: Supabase Dashboard → SQL Editor → New query → Run
-- ============================================================

-- Create listings table
CREATE TABLE listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  category VARCHAR(100) NOT NULL,
  seller_email VARCHAR(255) NOT NULL,
  image_url TEXT,
  location VARCHAR(255) DEFAULT 'Palo Alto, CA',
  -- "active" by default; the Stripe webhook sets it to "sold" when stock hits 0.
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  -- Units available. Each purchase decrements it; "sold" when it reaches 0.
  stock INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create messages table
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID REFERENCES listings(id) ON DELETE CASCADE,
  buyer_email VARCHAR(255) NOT NULL,
  seller_email VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Sellers: maps a seller email to their Stripe connected account (Stripe Connect).
CREATE TABLE sellers (
  email VARCHAR(255) PRIMARY KEY,
  stripe_account_id VARCHAR(255) NOT NULL,
  charges_enabled BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Orders: one row per checkout, confirmed by the Stripe webhook.
CREATE TABLE orders (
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

-- Create storage bucket for listing images
INSERT INTO storage.buckets (id, name, public) VALUES ('listing-images', 'listing-images', true);

-- Create policy for listing images storage
CREATE POLICY "Anyone can upload listing images" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'listing-images');

CREATE POLICY "Anyone can view listing images" ON storage.objects
FOR SELECT USING (bucket_id = 'listing-images');

-- Create indexes for better performance
CREATE INDEX idx_listings_category ON listings(category);
CREATE INDEX idx_listings_created_at ON listings(created_at DESC);
CREATE INDEX idx_listings_status ON listings(status);
CREATE INDEX idx_messages_listing_id ON messages(listing_id);
CREATE INDEX idx_orders_session ON orders(stripe_session_id);

-- Grant table privileges to the public API roles. RLS policies decide which
-- rows are allowed; these GRANTs are what let the roles touch the tables at all.
-- Writes to sellers/orders are NOT granted to the public roles: they happen on
-- the server with the service role key, which bypasses RLS.
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON listings TO anon, authenticated;
GRANT SELECT, INSERT ON messages TO anon, authenticated;
GRANT SELECT ON sellers TO anon, authenticated;

-- The service role (server, secret key) needs full access for trusted writes.
-- It has BYPASSRLS, so these GRANTs are all it needs. Some projects are missing
-- these by default, which makes every server-side write fail.
GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;

-- Enable Row Level Security (RLS)
ALTER TABLE listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE sellers ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- The browser may READ seller status (so the Buy Now button can appear) but
-- never write it. Orders stay private to the server.
CREATE POLICY "Anyone can view sellers" ON sellers FOR SELECT USING (true);

-- Create policies for listings (anyone can read, anyone can insert)
CREATE POLICY "Anyone can view listings" ON listings FOR SELECT USING (true);
CREATE POLICY "Anyone can create listings" ON listings FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update their own listings" ON listings FOR UPDATE USING (seller_email = current_setting('request.jwt.claims')::json->>'email');

-- Create policies for messages (anyone can read and insert)
CREATE POLICY "Anyone can view messages" ON messages FOR SELECT USING (true);
CREATE POLICY "Anyone can create messages" ON messages FOR INSERT WITH CHECK (true);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_listings_updated_at BEFORE UPDATE ON listings
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sellers_updated_at BEFORE UPDATE ON sellers
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Atomic stock decrement used by the Stripe webhook after a purchase.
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
