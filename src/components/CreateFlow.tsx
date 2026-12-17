"use client";

import { useState } from "react";
import Link from "next/link";
import CreateListingForm from "@/components/CreateListingForm";
import SellerDashboard from "@/components/SellerDashboard";

type ListingType = {
  key: string;
  title: string;
  desc: string;
  icon: string;
  enabled: boolean;
};

const TYPES: ListingType[] = [
  {
    key: "item",
    title: "Item for sale",
    desc: "Create a single listing for one item to sell.",
    icon: "🏷️",
    enabled: true,
  },
  {
    key: "multiple",
    title: "Create multiple listings",
    desc: "List several items at once. Coming soon.",
    icon: "🗂️",
    enabled: false,
  },
  {
    key: "vehicle",
    title: "Vehicle for sale",
    desc: "Car, motorcycle and more. Coming soon.",
    icon: "🚗",
    enabled: false,
  },
  {
    key: "home",
    title: "Home for sale or rent",
    desc: "Property listings. Coming soon.",
    icon: "🏠",
    enabled: false,
  },
];

export default function CreateFlow() {
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="flex min-h-[calc(100vh-61px)]">
      {/* Left sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-black/10 bg-white md:block">
        <div className="sticky top-[61px] p-4">
          <Link
            href="/"
            className="mb-4 inline-flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200"
            aria-label="Close"
          >
            ✕
          </Link>
          <h2 className="mb-4 font-display text-2xl font-extrabold text-gray-800">
            Create new listing
          </h2>
          <nav className="flex flex-col gap-1 text-sm">
            <button
              onClick={() => setSelected(null)}
              className={`rounded-lg px-2 py-1.5 text-left hover:bg-gray-100 ${
                selected === null || selected === "item"
                  ? "bg-blue-50 font-semibold text-blue-700"
                  : "text-gray-700"
              }`}
            >
              🏷️ Choose listing type
            </button>
            <button
              onClick={() => setSelected("your-listings")}
              className={`rounded-lg px-2 py-1.5 text-left hover:bg-gray-100 ${
                selected === "your-listings"
                  ? "bg-blue-50 font-semibold text-blue-700"
                  : "text-gray-700"
              }`}
            >
              📄 Your listings
            </button>
            <span className="rounded-lg px-2 py-1.5 text-gray-400">
              ❓ Seller help
            </span>
          </nav>
        </div>
      </aside>

      {/* Main area */}
      <section className="flex-1 p-4 sm:p-8">
        <div className="mb-2 md:hidden">
          <Link href="/" className="text-sm text-blue-600 hover:underline">
            ← Back to marketplace
          </Link>
        </div>

        {selected === "your-listings" ? (
          <SellerDashboard />
        ) : selected === "item" ? (
          <div className="mx-auto max-w-6xl">
            <button
              onClick={() => setSelected(null)}
              className="mb-4 text-sm text-blue-600 hover:underline"
            >
              ← Choose a different listing type
            </button>
            <h1 className="mb-1 font-display text-3xl font-extrabold text-gray-800">
              Item for sale
            </h1>
            <p className="mb-5 text-sm text-gray-500">
              Add a photo and the details. No account needed.
            </p>
            <CreateListingForm />
          </div>
        ) : (
          <div className="mx-auto max-w-3xl">
            <h1 className="mb-6 font-display text-3xl font-extrabold text-gray-800">
              Choose listing type
            </h1>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {TYPES.map((t) => (
                <button
                  key={t.key}
                  disabled={!t.enabled}
                  onClick={() => t.enabled && setSelected(t.key)}
                  className={`soft-card flex flex-col items-center gap-2 p-5 text-center transition ${
                    t.enabled
                      ? "cursor-pointer hover:-translate-y-1 hover:shadow-lg"
                      : "cursor-not-allowed opacity-55"
                  }`}
                >
                  <span className="grid h-16 w-16 place-items-center rounded-2xl bg-blue-50 text-3xl">
                    {t.icon}
                  </span>
                  <span className="font-display text-base font-bold text-gray-800">
                    {t.title}
                  </span>
                  <span className="text-xs text-gray-400">{t.desc}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
