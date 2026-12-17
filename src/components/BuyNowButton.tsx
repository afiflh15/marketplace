"use client";

import { useState } from "react";

export default function BuyNowButton({
  listingId,
  stock,
}: {
  listingId: string;
  stock: number;
}) {
  const max = Math.max(stock, 1);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function dec() {
    setQty((q) => Math.max(1, q - 1));
  }
  function inc() {
    setQty((q) => Math.min(max, q + 1));
  }

  async function buyNow() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ listingId, quantity: qty }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Could not start checkout.");
      }
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout.");
      setLoading(false);
    }
  }

  const stepBtn =
    "grid h-9 w-9 place-items-center text-lg font-bold text-gray-700 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent";

  return (
    <div className="flex flex-col gap-3">
      {/* Quantity stepper */}
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-gray-600">Quantity</span>
        <div className="flex items-center overflow-hidden rounded-full border border-black/10">
          <button type="button" onClick={dec} disabled={qty <= 1} className={stepBtn} aria-label="Decrease">
            −
          </button>
          <span className="w-10 text-center text-sm font-semibold text-gray-800">{qty}</span>
          <button type="button" onClick={inc} disabled={qty >= max} className={stepBtn} aria-label="Increase">
            +
          </button>
        </div>
        <span className="text-xs text-gray-400">{stock} available</span>
      </div>

      <button
        type="button"
        onClick={buyNow}
        disabled={loading}
        className="rounded-full bg-green-600 px-5 py-3 font-bold text-white shadow-md shadow-green-200 transition-colors hover:bg-green-700 disabled:opacity-60"
      >
        {loading ? "Redirecting to checkout…" : qty > 1 ? `Buy Now · ${qty} items` : "Buy Now"}
      </button>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">
          {error}
        </p>
      )}
    </div>
  );
}
