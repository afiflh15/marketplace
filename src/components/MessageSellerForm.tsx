"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function MessageSellerForm({
  listingId,
  sellerEmail,
  listingTitle,
}: {
  listingId: string;
  sellerEmail: string;
  listingTitle: string;
}) {
  const [buyerEmail, setBuyerEmail] = useState("");
  const [message, setMessage] = useState(`I want to buy your ${listingTitle}!`);
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus("sending");

    const { error: insertError } = await supabase.from("messages").insert({
      listing_id: listingId,
      buyer_email: buyerEmail.trim(),
      seller_email: sellerEmail,
      message: message.trim(),
    });

    if (insertError) {
      setError(insertError.message);
      setStatus("idle");
      return;
    }

    setStatus("sent");
  }

  const inputClass =
    "w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-300 focus:ring-4 focus:ring-blue-100";

  if (status === "sent") {
    return (
      <div className="rounded-lg bg-green-50 p-4 text-sm text-green-800 ring-1 ring-green-200">
        ✓ Your message was sent to the seller. They&rsquo;ll see your email to
        reply.
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <p className="text-sm font-semibold text-gray-700">Send seller a message</p>
      <input
        required
        type="email"
        value={buyerEmail}
        onChange={(e) => setBuyerEmail(e.target.value)}
        placeholder="Your email"
        className={inputClass}
      />
      <textarea
        required
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        rows={3}
        className={inputClass}
      />
      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={status === "sending"}
        className="rounded-full bg-blue-600 px-5 py-3 font-bold text-white shadow-md shadow-blue-200 transition-colors hover:bg-blue-700 disabled:opacity-60"
      >
        {status === "sending" ? "Sending…" : "Send"}
      </button>
    </form>
  );
}
