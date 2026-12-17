"use client";

import { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { CATEGORIES } from "@/lib/categories";
import { formatPrice } from "@/lib/format";
import type { Listing } from "@/lib/types";

const inputClass =
  "w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-300 focus:ring-4 focus:ring-blue-100";

type Draft = {
  title: string;
  price: string;
  stock: string;
  category: string;
  location: string;
  description: string;
};

export default function SellerDashboard() {
  const [email, setEmail] = useState("");
  const [activeEmail, setActiveEmail] = useState("");
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const load = useCallback(async (value: string) => {
    const target = value.trim().toLowerCase();
    if (!target) return;
    setLoading(true);
    setError(null);
    setEditingId(null);
    const { data, error: loadError } = await supabase
      .from("listings")
      .select("*")
      .eq("seller_email", target)
      .order("created_at", { ascending: false });
    if (loadError) {
      setError(loadError.message);
      setLoading(false);
      return;
    }
    setListings((data ?? []) as Listing[]);
    setActiveEmail(target);
    try {
      localStorage.setItem("sellerEmail", target);
    } catch {}
    setLoading(false);
  }, []);

  // Prefill from a previous session.
  useEffect(() => {
    try {
      const saved = localStorage.getItem("sellerEmail");
      if (saved) {
        setEmail(saved);
        load(saved);
      }
    } catch {}
  }, [load]);

  function startEdit(l: Listing) {
    setEditingId(l.id);
    setEditError(null);
    setDraft({
      title: l.title,
      price: String(l.price),
      stock: String(l.stock ?? 0),
      category: l.category,
      location: l.location ?? "",
      description: l.description ?? "",
    });
  }

  async function saveEdit(id: string) {
    if (!draft) return;
    setSaving(true);
    setEditError(null);
    try {
      const res = await fetch("/api/listing/update", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          listingId: id,
          sellerEmail: activeEmail,
          title: draft.title,
          price: Number(draft.price),
          stock: Number(draft.stock),
          category: draft.category,
          location: draft.location,
          description: draft.description,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save.");
      setListings((prev) => prev.map((l) => (l.id === id ? (data.listing as Listing) : l)));
      setEditingId(null);
      setDraft(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-1 font-display text-3xl font-extrabold text-gray-800">
        Your listings
      </h1>
      <p className="mb-5 text-sm text-gray-500">
        Enter your seller email to manage the items you listed.
      </p>

      {/* Email gate */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          load(email);
        }}
        className="mb-6 flex max-w-md gap-2"
      >
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className={inputClass}
        />
        <button
          type="submit"
          disabled={loading}
          className="shrink-0 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-200 transition-colors hover:bg-blue-700 disabled:opacity-60"
        >
          {loading ? "Loading…" : "Load"}
        </button>
      </form>

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">
          {error}
        </p>
      )}

      {activeEmail && !loading && listings.length === 0 && (
        <div className="soft-card p-10 text-center">
          <p className="mb-1 text-3xl">📭</p>
          <p className="font-display text-lg font-bold text-gray-700">
            No listings for {activeEmail}
          </p>
          <p className="text-sm text-gray-400">
            Make sure you used the same email you put on your listings.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {listings.map((l) => {
          const soldOut = l.status === "sold" || (l.stock ?? 0) <= 0;
          const isEditing = editingId === l.id;

          return (
            <div key={l.id} className="soft-card overflow-hidden">
              {!isEditing ? (
                <>
                  <div className="relative aspect-square w-full bg-blue-50">
                    {soldOut && (
                      <span className="absolute left-2 top-2 z-10 rounded-full bg-gray-800 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                        Sold out
                      </span>
                    )}
                    {l.image_url ? (
                      <Image
                        src={l.image_url}
                        alt={l.title}
                        fill
                        sizes="(max-width: 640px) 100vw, 33vw"
                        className="object-cover"
                      />
                    ) : (
                      <div className="grid h-full w-full place-items-center text-3xl text-blue-200">
                        🖼️
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="font-display text-lg font-extrabold text-gray-800">
                      {formatPrice(l.price)}
                    </p>
                    <p className="truncate text-sm font-medium text-gray-600" title={l.title}>
                      {l.title}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      {soldOut ? "Out of stock" : `${l.stock ?? 0} in stock`} · {l.category}
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(l)}
                        className="rounded-full bg-gray-800 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-gray-900"
                      >
                        Edit item
                      </button>
                      <Link
                        href={`/listing/${l.id}?view=seller`}
                        className="rounded-full px-3 py-2 text-xs font-semibold text-blue-600 hover:underline"
                      >
                        View
                      </Link>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-col gap-3 p-4">
                  <p className="font-display text-base font-bold text-gray-800">Edit item</p>
                  <label className="flex flex-col gap-1 text-xs font-medium text-gray-600">
                    Title
                    <input
                      value={draft?.title ?? ""}
                      onChange={(e) => setDraft((d) => (d ? { ...d, title: e.target.value } : d))}
                      className={inputClass}
                    />
                  </label>
                  <div className="flex gap-2">
                    <label className="flex flex-1 flex-col gap-1 text-xs font-medium text-gray-600">
                      Price (USD)
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={draft?.price ?? ""}
                        onChange={(e) => setDraft((d) => (d ? { ...d, price: e.target.value } : d))}
                        className={inputClass}
                      />
                    </label>
                    <label className="flex flex-1 flex-col gap-1 text-xs font-medium text-gray-600">
                      Stock
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={draft?.stock ?? ""}
                        onChange={(e) => setDraft((d) => (d ? { ...d, stock: e.target.value } : d))}
                        className={inputClass}
                      />
                    </label>
                  </div>
                  <label className="flex flex-col gap-1 text-xs font-medium text-gray-600">
                    Category
                    <select
                      value={draft?.category ?? CATEGORIES[0]}
                      onChange={(e) => setDraft((d) => (d ? { ...d, category: e.target.value } : d))}
                      className={inputClass}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium text-gray-600">
                    Location
                    <input
                      value={draft?.location ?? ""}
                      onChange={(e) => setDraft((d) => (d ? { ...d, location: e.target.value } : d))}
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium text-gray-600">
                    Description
                    <textarea
                      rows={3}
                      value={draft?.description ?? ""}
                      onChange={(e) =>
                        setDraft((d) => (d ? { ...d, description: e.target.value } : d))
                      }
                      className={inputClass}
                    />
                  </label>

                  {editError && (
                    <p className="rounded-lg bg-red-50 p-2 text-xs text-red-700 ring-1 ring-red-200">
                      {editError}
                    </p>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => saveEdit(l.id)}
                      disabled={saving}
                      className="rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
                    >
                      {saving ? "Saving…" : "Save changes"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setDraft(null);
                        setEditError(null);
                      }}
                      className="rounded-full px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
