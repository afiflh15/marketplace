import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Supabase's new "publishable" key (sb_publishable_...) replaces the legacy
// "anon" key. Accept either name so existing setups keep working.
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    "Missing Supabase environment variables. Copy .env.example to .env.local and fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
  );
}

// Public-key client. Safe to use on both the server and the browser because
// Row Level Security (see supabase/schema.sql) governs what it can do.
export const supabase = createClient(supabaseUrl, supabaseKey);

export const LISTING_IMAGES_BUCKET = "listing-images";
