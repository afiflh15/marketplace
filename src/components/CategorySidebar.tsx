import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";

export default function CategorySidebar({ active }: { active?: string }) {
  const items: { label: string; value?: string }[] = [
    { label: "Browse all" },
    ...CATEGORIES.map((c) => ({ label: c, value: c })),
  ];
  const current = active ?? "Browse all";

  return (
    <aside className="hidden w-64 shrink-0 self-start md:block">
      <div className="sticky top-[61px] max-h-[calc(100vh-61px)] overflow-y-auto p-4">
        <h2 className="mb-4 px-2 font-display text-2xl font-extrabold text-gray-800">
          Marketplace
        </h2>

        <h3 className="mb-2 px-2 text-xs font-bold uppercase tracking-wide text-gray-400">
          Categories
        </h3>
        <nav className="flex flex-col gap-0.5">
          {items.map((item) => {
            const isActive =
              (item.label === "Browse all" ? "Browse all" : item.value) ===
              current;
            const href = item.value
              ? `/?category=${encodeURIComponent(item.value)}`
              : "/";
            return (
              <Link
                key={item.label}
                href={href}
                className={`rounded-xl px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? "bg-blue-600 font-bold text-white shadow-sm"
                    : "font-medium text-gray-600 hover:bg-white hover:text-gray-900"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
