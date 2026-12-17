import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/listing/update
// Body: { listingId, sellerEmail, title?, price?, stock?, category?, location?, description? }
// Lets a seller edit their own listing. Ownership is checked by matching the
// seller email on the listing (the app has no login).
export async function POST(req: NextRequest) {
  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    // fall through
  }

  const listingId = typeof body.listingId === "string" ? body.listingId : "";
  const sellerEmail =
    typeof body.sellerEmail === "string" ? body.sellerEmail.trim().toLowerCase() : "";

  if (!listingId || !sellerEmail) {
    return NextResponse.json(
      { error: "listingId and sellerEmail are required." },
      { status: 400 }
    );
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();

    const { data: listing } = await supabaseAdmin
      .from("listings")
      .select("id, seller_email")
      .eq("id", listingId)
      .maybeSingle();

    if (!listing) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }
    if ((listing.seller_email ?? "").trim().toLowerCase() !== sellerEmail) {
      return NextResponse.json(
        { error: "That email doesn't match this listing's seller." },
        { status: 403 }
      );
    }

    // Build the update from provided fields only.
    const update: Record<string, unknown> = {};

    if (typeof body.title === "string") {
      const t = body.title.trim();
      if (!t) return NextResponse.json({ error: "Title can't be empty." }, { status: 400 });
      update.title = t;
    }

    if (body.price !== undefined) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price < 0) {
        return NextResponse.json({ error: "Invalid price." }, { status: 400 });
      }
      update.price = price;
    }

    if (body.stock !== undefined) {
      const stock = Math.floor(Number(body.stock));
      if (!Number.isFinite(stock) || stock < 0) {
        return NextResponse.json({ error: "Invalid stock." }, { status: 400 });
      }
      update.stock = stock;
      // Keep status in sync with stock.
      update.status = stock > 0 ? "active" : "sold";
    }

    if (typeof body.category === "string" && body.category.trim()) {
      update.category = body.category.trim();
    }

    if (typeof body.location === "string") {
      update.location = body.location.trim() || null;
    }

    if (typeof body.description === "string") {
      update.description = body.description.trim() || null;
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
    }

    const { data: updated, error: updateError } = await supabaseAdmin
      .from("listings")
      .update(update)
      .eq("id", listingId)
      .select("*")
      .maybeSingle();
    if (updateError) throw updateError;

    return NextResponse.json({ ok: true, listing: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Could not update listing.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
