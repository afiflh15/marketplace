"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Image from "next/image";
import { supabase, LISTING_IMAGES_BUCKET } from "@/lib/supabase";
import { CATEGORIES } from "@/lib/categories";

export default function CreateListingForm() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("1");
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [location, setLocation] = useState("");
  const [email, setEmail] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null;
    setFile(picked);
    setPreview(picked ? URL.createObjectURL(picked) : null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const priceNumber = Number(price);
    if (!Number.isFinite(priceNumber) || priceNumber < 0) {
      setError("Please enter a valid price.");
      return;
    }

    const stockNumber = Math.floor(Number(stock));
    if (!Number.isFinite(stockNumber) || stockNumber < 1) {
      setError("Please enter a valid stock (at least 1).");
      return;
    }

    setSubmitting(true);
    try {
      let imageUrl: string | null = null;

      // 1. Upload the photo to Supabase Storage (if provided).
      if (file) {
        const ext = file.name.split(".").pop() || "jpg";
        const path = `${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from(LISTING_IMAGES_BUCKET)
          .upload(path, file, { cacheControl: "3600", upsert: false });
        if (uploadError) throw uploadError;

        const { data: publicUrl } = supabase.storage
          .from(LISTING_IMAGES_BUCKET)
          .getPublicUrl(path);
        imageUrl = publicUrl.publicUrl;
      }

      // 2. Insert the listing row.
      const { error: insertError } = await supabase.from("listings").insert({
        title: title.trim(),
        description: description.trim() || null,
        price: priceNumber,
        stock: stockNumber,
        category,
        location: location.trim() || null,
        seller_email: email.trim().toLowerCase(),
        image_url: imageUrl,
      });

      if (insertError) throw insertError;

      // Back to the marketplace home so the new listing shows in the grid.
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setSubmitting(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-300 focus:ring-4 focus:ring-blue-100";

  return (
    <form
      onSubmit={onSubmit}
      className="grid gap-6 md:grid-cols-[1.7fr_1fr] md:items-start"
    >
      {/* Left: form fields */}
      <div className="soft-card grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
        <label className="col-span-2 flex flex-col gap-1 text-sm font-medium text-gray-700">
          Photo
          <input
            type="file"
            accept="image/*"
            onChange={onPickFile}
            className="text-sm text-gray-600 file:mr-3 file:rounded-full file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
          />
        </label>

        <label className="col-span-2 flex flex-col gap-1 text-sm font-medium text-gray-700">
          Title
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Bike 24 inch"
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Price (USD)
          <input
            required
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="99"
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Stock
          <input
            required
            type="number"
            min="1"
            step="1"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            placeholder="1"
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Category
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={inputClass}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Location
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Jakarta, Indonesia"
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Your email
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className={inputClass}
          />
        </label>

        <label className="col-span-2 flex flex-col gap-1 text-sm font-medium text-gray-700">
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            placeholder="Describe your item…"
            className={inputClass}
          />
        </label>

        {error && (
          <p className="col-span-2 rounded-lg bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="col-span-2 rounded-full bg-blue-600 px-5 py-3 font-bold text-white shadow-md shadow-blue-200 transition-colors hover:bg-blue-700 disabled:opacity-60"
        >
          {submitting ? "Publishing…" : "Publish listing"}
        </button>
      </div>

      {/* Right: live preview */}
      <div className="soft-card p-5 md:sticky md:top-[76px]">
        <p className="mb-3 text-sm font-bold text-gray-400">Preview</p>
        <div className="relative mx-auto aspect-square w-full max-w-[240px] overflow-hidden rounded-2xl bg-blue-50">
          {preview ? (
            <Image src={preview} alt="Preview" fill className="object-cover" />
          ) : (
            <div className="grid h-full w-full place-items-center text-4xl text-blue-200">
              🖼️
            </div>
          )}
        </div>
        <p className="mt-3 font-display text-xl font-extrabold text-gray-800">
          {title || "Title"}
        </p>
        <p className="font-semibold text-gray-700">
          {price ? `$${price}` : "Price"}
        </p>
        <p className="mt-1 text-sm text-gray-400">
          {category}
          {location.trim() ? ` · ${location.trim()}` : ""}
        </p>
      </div>
    </form>
  );
}
