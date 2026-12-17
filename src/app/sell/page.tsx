import Link from "next/link";
import ConnectStripe from "@/components/ConnectStripe";

export const dynamic = "force-dynamic";

export default async function SellPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; done?: string }>;
}) {
  const { email, done } = await searchParams;

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5 p-4 sm:p-6">
      <Link href="/" className="text-sm text-blue-600 hover:underline">
        ← Back to marketplace
      </Link>

      <div>
        <h1 className="font-display text-3xl font-extrabold text-gray-800">
          Get paid for your listings
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          Connect a Stripe account to accept payments. Once you finish Stripe&rsquo;s
          onboarding, every listing with your email gets a <strong>Buy Now</strong>{" "}
          button. The marketplace keeps a 10% fee on each sale; the rest goes to you.
        </p>
      </div>

      <ConnectStripe initialEmail={email ?? ""} justReturned={done === "1"} />

      <p className="text-xs text-gray-400">
        This is Stripe test mode. During onboarding you can use test data — no real
        business or bank details are needed.
      </p>
    </div>
  );
}
