import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { sendMail, isMailConfigured } from "@/lib/mailer";
import { buildSellerSaleEmail, buildBuyerInvoiceEmail } from "@/lib/emails";

// Must run on the Node.js runtime so we can read the raw request body and
// verify the Stripe signature.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/stripe/webhook
// Stripe calls this to confirm events. We verify the signature, then:
//  - checkout.session.completed -> mark the order paid and the listing sold
//  - account.updated            -> update the seller's charges_enabled flag
export async function POST(req: NextRequest) {
  const signature = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json(
      { error: "Missing signature or STRIPE_WEBHOOK_SECRET." },
      { status: 400 }
    );
  }

  // Raw body is required for signature verification.
  const rawBody = await req.text();

  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown error";
    return NextResponse.json(
      { error: `Signature verification failed: ${message}` },
      { status: 400 }
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
        break;
      case "account.updated":
        await handleAccountUpdated(event.data.object as Stripe.Account);
        break;
      default:
        // Ignore other event types.
        break;
    }
  } catch (err) {
    console.error("Webhook handler error:", err);
    // 500 tells Stripe to retry later.
    return NextResponse.json({ error: "Handler failed." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  // Only act on a genuinely paid session.
  if (session.payment_status !== "paid") return;

  const supabaseAdmin = getSupabaseAdmin();
  const listingId = session.metadata?.listing_id ?? null;
  const quantity = Math.max(1, Math.floor(Number(session.metadata?.quantity ?? "1")) || 1);
  const buyerEmail =
    session.customer_details?.email ?? session.customer_email ?? null;
  const paymentIntent =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id ?? null;

  // Flip the pending order to paid (idempotent).
  await supabaseAdmin
    .from("orders")
    .update({
      status: "paid",
      buyer_email: buyerEmail,
      stripe_payment_intent: paymentIntent,
    })
    .eq("stripe_session_id", session.id);

  // Reduce stock by the quantity purchased; mark "sold" when it reaches zero.
  if (listingId) {
    const { data: current } = await supabaseAdmin
      .from("listings")
      .select("stock")
      .eq("id", listingId)
      .maybeSingle();
    const newStock = Math.max((current?.stock ?? 0) - quantity, 0);
    await supabaseAdmin
      .from("listings")
      .update({ stock: newStock, status: newStock > 0 ? "active" : "sold" })
      .eq("id", listingId);
  }

  // Notify the seller (sale) and the buyer (invoice). Email failures must not
  // fail the webhook — the order is already recorded.
  if (isMailConfigured()) {
    try {
      const { data: order } = await supabaseAdmin
        .from("orders")
        .select("seller_email, amount, platform_fee, listing:listings(title)")
        .eq("stripe_session_id", session.id)
        .maybeSingle();

      if (order) {
        const listingField = order.listing as unknown;
        const title = Array.isArray(listingField)
          ? (listingField[0]?.title ?? "your item")
          : ((listingField as { title?: string } | null)?.title ?? "your item");

        // Seller: your item sold.
        await sendMail({
          to: order.seller_email,
          ...buildSellerSaleEmail({
            listingTitle: title,
            buyerEmail,
            amount: order.amount,
            platformFee: order.platform_fee,
            quantity,
          }),
        });

        // Buyer: purchase receipt.
        if (buyerEmail) {
          await sendMail({
            to: buyerEmail,
            ...buildBuyerInvoiceEmail({
              listingTitle: title,
              sellerEmail: order.seller_email,
              amount: order.amount,
              quantity,
            }),
          });
        }
      }
    } catch (e) {
      console.error("Sale notification email failed:", e);
    }
  }
}

async function handleAccountUpdated(account: Stripe.Account) {
  const supabaseAdmin = getSupabaseAdmin();
  await supabaseAdmin
    .from("sellers")
    .update({
      charges_enabled: account.charges_enabled ?? false,
      updated_at: new Date().toISOString(),
    })
    .eq("stripe_account_id", account.id);
}
