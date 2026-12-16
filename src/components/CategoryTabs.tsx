import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";

export default function CategoryTabs({
  active,
  query,
}: {
  active?: string;
  query?: string;
}) {
  const tabs = ["All", ...CATEGORIES];

  function hrefFor(category: string) {
    const params = new URLSearchParams();
    if (category !== "All") params.set("category", category);
    if (query) params.set("q", query);
    const qs = params.toString();
    return qs ? `/?${qs}` : "/";
  }

  const current = active ?? "All";

  return (
    <div className="flex flex-wrap gap-2">
      {tabs.map((category) => {
        const isActive = category === current;
        return (
          <Link
            key={category}
            href={hrefFor(category)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
              isActive
                ? "bg-blue-600 text-white shadow-sm"
                : "border border-black/5 bg-white text-gray-600 hover:bg-blue-50"
            }`}
          >
            {category}
          </Link>
        );
      })}
    </div>
  );
}
