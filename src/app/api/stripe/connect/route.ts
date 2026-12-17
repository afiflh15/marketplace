import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { getBaseUrl } from "@/lib/baseUrl";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/stripe/connect
// Body: { email }
// Creates (or reuses) a Stripe Standard connected account for this seller email
// and returns a hosted onboarding link to redirect the seller to.
export async function POST(req: NextRequest) {
  let email = "";
  try {
    const body = await req.json();
    email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  } catch {
    // fall through to the validation below
  }

  if (!email) {
    return NextResponse.json({ error: "Email is required." }, { status: 400 });
  }

  try {
    const stripe = getStripe();
    const supabaseAdmin = getSupabaseAdmin();

    // Reuse an existing connected account for this email if we created one before.
    const { data: existing } = await supabaseAdmin
      .from("sellers")
      .select("stripe_account_id")
      .eq("email", email)
      .maybeSingle();

    let accountId = existing?.stripe_account_id;

    if (!accountId) {
      // Standard accounts avoid the sandbox "losses collector" error that
      // Express accounts hit in new sandboxes.
      const account = await stripe.accounts.create({ type: "standard", email });
      accountId = account.id;

      const { error: upsertError } = await supabaseAdmin.from("sellers").upsert({
        email,
        stripe_account_id: accountId,
        charges_enabled: false,
      });
      if (upsertError) throw upsertError;
    }

    const base = getBaseUrl(req);
    const accountLink = await stripe.accountLinks.create({
      account: accountId,
      // If the link expires before they finish, Stripe sends them here to retry.
      refresh_url: `${base}/sell?email=${encodeURIComponent(email)}`,
      // Where Stripe returns them after onboarding.
      return_url: `${base}/sell?email=${encodeURIComponent(email)}&done=1`,
      type: "account_onboarding",
    });

    return NextResponse.json({ url: accountLink.url });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not start onboarding.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// GET /api/stripe/connect?email=...
// Returns the seller's current onboarding status, refreshed from Stripe so the
// UI updates immediately after the seller returns (without waiting for the
// account.updated webhook).
export async function GET(req: NextRequest) {
  const email = req.nextUrl.searchParams.get("email")?.trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ error: "Email is required." }, { status: 400 });
  }

  try {
    const stripe = getStripe();
    const supabaseAdmin = getSupabaseAdmin();

    const { data: seller } = await supabaseAdmin
      .from("sellers")
      .select("stripe_account_id, charges_enabled")
      .eq("email", email)
      .maybeSingle();

    if (!seller) {
      return NextResponse.json({ exists: false, onboarded: false });
    }

    let chargesEnabled = seller.charges_enabled;
    try {
      const account = await stripe.accounts.retrieve(seller.stripe_account_id);
      chargesEnabled = account.charges_enabled ?? false;
      if (chargesEnabled !== seller.charges_enabled) {
        await supabaseAdmin
          .from("sellers")
          .update({ charges_enabled: chargesEnabled, updated_at: new Date().toISOString() })
          .eq("email", email);
      }
    } catch {
      // If Stripe is unreachable, fall back to the stored value.
    }

    return NextResponse.json({ exists: true, onboarded: chargesEnabled });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not check status.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
