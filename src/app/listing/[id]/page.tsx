import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Listing } from "@/lib/types";
import { formatPrice, timeAgo } from "@/lib/format";
import MessageSellerForm from "@/components/MessageSellerForm";
import BuyNowButton from "@/components/BuyNowButton";

export const dynamic = "force-dynamic";

export default async function ListingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const { id } = await params;
  const { view } = await searchParams;
  // Seller preview (opened from "Your listings"): read-only, no Buy Now/message.
  const sellerView = view === "seller";

  const { data, error } = await supabase
    .from("listings")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) notFound();
  const listing = data as Listing;

  // Is this seller onboarded with Stripe? Only then can the item be purchased.
  const { data: sellerRow } = await supabase
    .from("sellers")
    .select("charges_enabled")
    .eq("email", listing.seller_email)
    .maybeSingle();

  const sellerOnboarded = !!sellerRow?.charges_enabled;
  const stock = listing.stock ?? 0;
  const soldOut = listing.status === "sold" || stock <= 0;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5 p-4 sm:p-6">
      <Link href="/" className="text-sm text-blue-600 hover:underline">
        ← Back to marketplace
      </Link>

      <div className="grid gap-6 md:grid-cols-[0.9fr_1.4fr] md:items-start">
        {/* Image */}
        <div className="soft-card relative aspect-square w-full overflow-hidden bg-blue-50">
          {listing.image_url ? (
            <Image
              src={listing.image_url}
              alt={listing.title}
              fill
              sizes="(max-width: 768px) 100vw, 60vw"
              className="object-cover"
              priority
            />
          ) : (
            <div className="grid h-full w-full place-items-center text-5xl text-blue-200">
              🖼️
            </div>
          )}
        </div>

        {/* Everything except the image — one card, two columns on wide screens */}
        <div className="soft-card p-6">
          <div className={`grid gap-6 ${sellerView ? "" : "lg:grid-cols-2 lg:items-start"}`}>
            <div className="flex flex-col gap-5">
              {sellerView && (
                <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800 ring-1 ring-blue-200">
                  Seller preview — this is how buyers see your item. Edit it from{" "}
                  <strong>Create listing → Your listings</strong>.
                </p>
              )}
          <div>
            <div className="flex items-start justify-between gap-3">
              <h1 className="font-display text-3xl font-extrabold text-gray-800">
                {listing.title}
              </h1>
              {soldOut && (
                <span className="shrink-0 rounded-full bg-gray-800 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
                  Sold out
                </span>
              )}
            </div>
            <p className="mt-1 font-display text-2xl font-bold text-blue-600">
              {formatPrice(listing.price)}
            </p>
            <p className="mt-2 text-sm text-gray-500">
              Listed {timeAgo(listing.created_at)}
              {listing.location ? ` · ${listing.location}` : ""}
            </p>
            <span className="mt-2 inline-block rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
              {listing.category}
            </span>
            <p className="mt-3 text-sm font-semibold text-gray-700">
              {soldOut ? "Out of stock" : `${stock} in stock`}
            </p>
          </div>

          {listing.description && (
            <div>
              <p className="text-sm font-semibold text-gray-700">Description</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600">
                {listing.description}
              </p>
            </div>
          )}

          <div>
            <p className="text-sm font-semibold text-gray-700">
              Seller information
            </p>
            <p className="mt-1 text-sm text-gray-600">{listing.seller_email}</p>
          </div>

          {/* Purchase section (hidden in seller preview) */}
          {!sellerView && (
            <div className="border-t border-black/10 pt-4">
              {soldOut ? (
                <p className="rounded-lg bg-gray-100 p-3 text-sm font-medium text-gray-600">
                  This item is out of stock.
                </p>
              ) : sellerOnboarded ? (
                <BuyNowButton listingId={listing.id} stock={stock} />
              ) : (
                <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-200">
                  This seller hasn&rsquo;t set up payments yet, so this item
                  can&rsquo;t be purchased online. You can still message them below.
                </p>
              )}
            </div>
          )}
            </div>

            {/* Message seller — hidden in seller preview */}
            {!sellerView && (
              <div className="border-t border-black/10 pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                <MessageSellerForm
                  listingId={listing.id}
                  listingTitle={listing.title}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
