import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { sendMail, isMailConfigured } from "@/lib/mailer";
import { buildSellerMessageEmail } from "@/lib/emails";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/message
// Body: { listingId, buyerEmail, message }
// Saves the message and emails the seller (reply-to = buyer).
export async function POST(req: NextRequest) {
  let listingId = "";
  let buyerEmail = "";
  let message = "";
  try {
    const body = await req.json();
    listingId = typeof body?.listingId === "string" ? body.listingId : "";
    buyerEmail = typeof body?.buyerEmail === "string" ? body.buyerEmail.trim() : "";
    message = typeof body?.message === "string" ? body.message.trim() : "";
  } catch {
    // fall through
  }

  if (!listingId || !buyerEmail || !message) {
    return NextResponse.json(
      { error: "listingId, buyerEmail and message are required." },
      { status: 400 }
    );
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();

    // Get the seller email + title from the listing (don't trust the client).
    const { data: listing } = await supabaseAdmin
      .from("listings")
      .select("seller_email, title")
      .eq("id", listingId)
      .maybeSingle();

    if (!listing) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }

    const { error: insertError } = await supabaseAdmin.from("messages").insert({
      listing_id: listingId,
      buyer_email: buyerEmail,
      seller_email: listing.seller_email,
      message,
    });
    if (insertError) throw insertError;

    // Email the seller. If email isn't configured or fails, the message is still
    // saved — we just report emailSent:false.
    let emailSent = false;
    if (isMailConfigured()) {
      try {
        await sendMail({
          to: listing.seller_email,
          ...buildSellerMessageEmail({
            listingTitle: listing.title,
            buyerEmail,
            message,
          }),
        });
        emailSent = true;
      } catch (e) {
        console.error("Seller message email failed:", e);
      }
    }

    return NextResponse.json({ ok: true, emailSent });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Could not send message.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
