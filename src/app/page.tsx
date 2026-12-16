import { supabase } from "@/lib/supabase";
import type { Listing } from "@/lib/types";
import CategorySidebar from "@/components/CategorySidebar";
import CategoryTabs from "@/components/CategoryTabs";
import SearchBar from "@/components/SearchBar";
import ListingCard from "@/components/ListingCard";

// Listings change often, so always render fresh on request.
export const dynamic = "force-dynamic";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const { category, q } = await searchParams;

  let query = supabase
    .from("listings")
    .select("*")
    .order("created_at", { ascending: false });

  if (category) query = query.eq("category", category);
  if (q) query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`);

  const { data, error } = await query;
  const listings = (data ?? []) as Listing[];

  return (
    <div className="flex">
      <CategorySidebar active={category} />

      <section className="flex-1 p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="font-display text-3xl font-extrabold text-gray-800">
            {category ?? "Today's picks"}
          </h1>
          <SearchBar />
        </div>

        {/* Horizontal category tabs — shown on small screens where the
            left sidebar is hidden. */}
        <div className="mt-4 md:hidden">
          <CategoryTabs active={category} query={q} />
        </div>

        <div className="mt-5">
          {error ? (
            <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-200">
              Could not load listings: {error.message}
            </div>
          ) : listings.length === 0 ? (
            <div className="soft-card p-12 text-center">
              <p className="mb-1 text-4xl">🛍️</p>
              <p className="font-display text-lg font-bold text-gray-700">
                {q || category
                  ? "No listings match your filters yet."
                  : "No listings yet"}
              </p>
              <p className="text-sm text-gray-400">
                {q || category
                  ? "Try another category or search."
                  : "Be the first to create one!"}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
