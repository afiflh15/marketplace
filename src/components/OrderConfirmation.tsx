"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatPrice } from "@/lib/format";

type OrderView = {
  status: "pending" | "paid";
  amount: number;
  platform_fee: number;
  buyer_email: string | null;
  listing: { title: string | null } | null;
};

export default function OrderConfirmation({ sessionId }: { sessionId: string | null }) {
  const [order, setOrder] = useState<OrderView | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!sessionId) {
      setDone(true);
      return;
    }

    let attempts = 0;
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;

    async function poll() {
      attempts += 1;
      try {
        const res = await fetch(`/api/order?session_id=${encodeURIComponent(sessionId!)}`);
        const data = await res.json();
        if (!cancelled && data.found) {
          setOrder(data.order);
          // Keep polling a few times until the webhook marks it paid.
          if (data.order.status === "paid") {
            setDone(true);
            return;
          }
        }
      } catch {
        // ignore and retry
      }
      if (!cancelled && attempts < 6) {
        timer = setTimeout(poll, 1500);
      } else if (!cancelled) {
        setDone(true);
      }
    }

    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [sessionId]);

  const paid = order?.status === "paid";

  return (
    <div className="soft-card flex flex-col items-center gap-4 p-8 text-center">
      <div className="grid h-16 w-16 place-items-center rounded-full bg-green-100 text-3xl">
        ✓
      </div>
      <h1 className="font-display text-3xl font-extrabold text-gray-800">
        Payment successful!
      </h1>

      {order ? (
        <div className="w-full max-w-sm rounded-xl bg-gray-50 p-4 text-left text-sm text-gray-700 ring-1 ring-black/5">
          {order.listing?.title && (
            <p className="mb-1">
              <span className="text-gray-400">Item:</span>{" "}
              <strong>{order.listing.title}</strong>
            </p>
          )}
          <p className="mb-1">
            <span className="text-gray-400">Total paid:</span>{" "}
            {formatPrice(order.amount / 100)}
          </p>
          <p className="mb-1">
            <span className="text-gray-400">Platform fee:</span>{" "}
            {formatPrice(order.platform_fee / 100)}
          </p>
          <p>
            <span className="text-gray-400">Status:</span>{" "}
            {paid ? (
              <span className="font-semibold text-green-700">Confirmed · item marked Sold</span>
            ) : done ? (
              <span className="font-semibold text-amber-700">
                Processing — refresh in a moment
              </span>
            ) : (
              <span className="text-gray-500">Confirming payment…</span>
            )}
          </p>
        </div>
      ) : done ? (
        <p className="text-sm text-gray-500">
          Your payment went through. The order is being recorded.
        </p>
      ) : (
        <p className="text-sm text-gray-500">Loading your order…</p>
      )}

      <Link
        href="/"
        className="mt-2 rounded-full bg-blue-600 px-6 py-3 font-bold text-white shadow-md shadow-blue-200 transition-colors hover:bg-blue-700"
      >
        Back to marketplace
      </Link>
    </div>
  );
}
