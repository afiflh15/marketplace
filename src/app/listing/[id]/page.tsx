import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Listing } from "@/lib/types";
import { formatPrice, timeAgo } from "@/lib/format";
import MessageSellerForm from "@/components/MessageSellerForm";

export const dynamic = "force-dynamic";

export default async function ListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { data, error } = await supabase
    .from("listings")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) notFound();
  const listing = data as Listing;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5 p-4 sm:p-6">
      <Link href="/" className="text-sm text-blue-600 hover:underline">
        ← Back to marketplace
      </Link>

      <div className="grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-start">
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

        {/* Details + message seller */}
        <div className="soft-card flex flex-col gap-5 p-6">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-gray-800">
              {listing.title}
            </h1>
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

          <div className="border-t border-black/10 pt-4">
            <MessageSellerForm
              listingId={listing.id}
              sellerEmail={listing.seller_email}
              listingTitle={listing.title}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
