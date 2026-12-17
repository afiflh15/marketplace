"use client";

import { useEffect, useState, useCallback } from "react";

type Status = "unknown" | "checking" | "onboarded" | "not_onboarded";

export default function ConnectStripe({
  initialEmail,
  justReturned,
}: {
  initialEmail: string;
  justReturned: boolean;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [status, setStatus] = useState<Status>("unknown");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkStatus = useCallback(async (value: string) => {
    const target = value.trim().toLowerCase();
    if (!target) return;
    setStatus("checking");
    setError(null);
    try {
      const res = await fetch(`/api/stripe/connect?email=${encodeURIComponent(target)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not check status.");
      setStatus(data.onboarded ? "onboarded" : "not_onboarded");
    } catch (err) {
      setStatus("unknown");
      setError(err instanceof Error ? err.message : "Could not check status.");
    }
  }, []);

  // When the seller returns from Stripe (or lands with ?email=), check status.
  useEffect(() => {
    if (initialEmail) checkStatus(initialEmail);
  }, [initialEmail, checkStatus]);

  async function startOnboarding() {
    const target = email.trim().toLowerCase();
    if (!target) {
      setError("Please enter your email.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/connect", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: target }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start onboarding.");
      // Redirect to Stripe's hosted onboarding.
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start onboarding.");
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-300 focus:ring-4 focus:ring-blue-100";

  return (
    <div className="soft-card flex flex-col gap-4 p-6">
      {status === "onboarded" ? (
        <div className="rounded-lg bg-green-50 p-4 text-sm text-green-800 ring-1 ring-green-200">
          ✓ <strong>{email}</strong> is connected and ready to accept payments.
          Any listing with this email now shows a <strong>Buy Now</strong> button.
        </div>
      ) : (
        <>
          {justReturned && status !== "checking" && (
            <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-200">
              Onboarding isn&rsquo;t finished yet. Finish the Stripe steps, then
              check again.
            </div>
          )}
          <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
            Your seller email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={inputClass}
            />
            <span className="text-xs text-gray-400">
              Use the same email you put on your listings.
            </span>
          </label>

          <button
            type="button"
            onClick={startOnboarding}
            disabled={loading}
            className="rounded-full bg-blue-600 px-5 py-3 font-bold text-white shadow-md shadow-blue-200 transition-colors hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? "Redirecting to Stripe…" : "Connect with Stripe"}
          </button>

          <button
            type="button"
            onClick={() => checkStatus(email)}
            disabled={status === "checking"}
            className="text-sm font-medium text-blue-600 hover:underline disabled:opacity-60"
          >
            {status === "checking" ? "Checking status…" : "I already connected — check my status"}
          </button>
        </>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">
          {error}
        </p>
      )}
    </div>
  );
}
