import { NextRequest, NextResponse } from "next/server";
import { getStripe, platformFeeInCents } from "@/lib/stripe";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { getBaseUrl } from "@/lib/baseUrl";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/checkout
// Body: { listingId }
// Creates a Stripe Checkout Session as a DIRECT CHARGE on the seller's
// connected account, with the marketplace's platform fee taken as an
// application fee. Returns the hosted Checkout URL to redirect the buyer to.
export async function POST(req: NextRequest) {
  let listingId = "";
  let quantity = 1;
  try {
    const body = await req.json();
    listingId = typeof body?.listingId === "string" ? body.listingId : "";
    quantity = Math.floor(Number(body?.quantity));
    if (!Number.isFinite(quantity) || quantity < 1) quantity = 1;
  } catch {
    // fall through
  }

  if (!listingId) {
    return NextResponse.json({ error: "listingId is required." }, { status: 400 });
  }

  try {
    const stripe = getStripe();
    const supabaseAdmin = getSupabaseAdmin();

    // Load the listing from the database (not from the client) so price and
    // seller can't be tampered with.
    const { data: listing } = await supabaseAdmin
      .from("listings")
      .select("id, title, price, image_url, seller_email, status, stock")
      .eq("id", listingId)
      .maybeSingle();

    if (!listing) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }
    const available = listing.stock ?? 0;
    if (listing.status === "sold" || available <= 0) {
      return NextResponse.json({ error: "This item is out of stock." }, { status: 409 });
    }
    if (quantity > available) {
      return NextResponse.json(
        { error: `Only ${available} in stock.` },
        { status: 409 }
      );
    }

    // The seller must have finished Stripe onboarding to be paid.
    const { data: seller } = await supabaseAdmin
      .from("sellers")
      .select("stripe_account_id, charges_enabled")
      .eq("email", listing.seller_email)
      .maybeSingle();

    if (!seller || !seller.charges_enabled) {
      return NextResponse.json(
        { error: "This seller hasn't set up payments yet." },
        { status: 400 }
      );
    }

    const unitAmount = Math.round(Number(listing.price) * 100); // cents per unit
    const amount = unitAmount * quantity; // total in cents
    const fee = platformFeeInCents(amount);
    const base = getBaseUrl(req);

    const includeImage =
      typeof listing.image_url === "string" && listing.image_url.startsWith("http");

    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        line_items: [
          {
            quantity,
            price_data: {
              currency: "usd",
              unit_amount: unitAmount,
              product_data: {
                name: listing.title,
                ...(includeImage ? { images: [listing.image_url as string] } : {}),
              },
            },
          },
        ],
        // Platform fee kept by the marketplace; the rest goes to the seller.
        payment_intent_data: { application_fee_amount: fee },
        success_url: `${base}/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${base}/listing/${listing.id}`,
        metadata: {
          listing_id: listing.id,
          seller_email: listing.seller_email,
          quantity: String(quantity),
        },
      },
      // Direct charge: run this on the seller's connected account.
      { stripeAccount: seller.stripe_account_id }
    );

    // Record a pending order now; the webhook flips it to "paid" once payment
    // succeeds. onConflict keeps it idempotent if the buyer retries.
    const { error: orderError } = await supabaseAdmin.from("orders").upsert(
      {
        listing_id: listing.id,
        seller_email: listing.seller_email,
        seller_account_id: seller.stripe_account_id,
        amount,
        platform_fee: fee,
        currency: "usd",
        stripe_session_id: session.id,
        status: "pending",
      },
      { onConflict: "stripe_session_id" }
    );
    if (orderError) throw orderError;

    return NextResponse.json({ url: session.url });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not start checkout.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
