import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Server-only Supabase client that uses the SERVICE ROLE key. This key bypasses
// Row Level Security, so it is only used inside API route handlers for trusted
// writes (saving connected accounts, recording orders, marking listings sold).
//
// NEVER import this file into a client component, and never expose the service
// role key with a NEXT_PUBLIC_ prefix.
//
// Created lazily (on first use) so a missing key fails a request — not the
// build or an unrelated page render.
let client: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (client) return client;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Missing Supabase admin env vars. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local and in Vercel."
    );
  }

  client = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return client;
}
