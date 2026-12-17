import Image from "next/image";
import Link from "next/link";
import type { Listing } from "@/lib/types";
import { formatPrice } from "@/lib/format";

export default function ListingCard({ listing }: { listing: Listing }) {
  return (
    <Link
      href={`/listing/${listing.id}`}
      className="group soft-card overflow-hidden transition-transform duration-200 hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="relative aspect-square w-full bg-blue-50">
        {(listing.status === "sold" || (listing.stock ?? 0) <= 0) && (
          <span className="absolute left-2 top-2 z-10 rounded-full bg-gray-800 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
            Sold out
          </span>
        )}
        {listing.image_url ? (
          <Image
            src={listing.image_url}
            alt={listing.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-3xl text-blue-200">
            🖼️
          </div>
        )}
      </div>
      <div className="p-3">
        <p className="font-display text-lg font-extrabold text-gray-800">
          {formatPrice(listing.price)}
        </p>
        <p className="truncate text-sm font-medium text-gray-600" title={listing.title}>
          {listing.title}
        </p>
        <p className="mt-1 truncate text-xs text-gray-400">
          {listing.location ?? "—"}
        </p>
      </div>
    </Link>
  );
}
