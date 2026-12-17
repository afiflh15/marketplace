import OrderConfirmation from "@/components/OrderConfirmation";

export const dynamic = "force-dynamic";

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id } = await searchParams;

  return (
    <div className="mx-auto max-w-lg p-4 sm:p-10">
      <OrderConfirmation sessionId={session_id ?? null} />
    </div>
  );
}
