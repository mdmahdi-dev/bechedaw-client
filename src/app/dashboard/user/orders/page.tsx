import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { OrdersPanel } from "@/components/orders-panel";
import { SellerGate } from "@/components/seller-gate";

export const metadata: Metadata = {
  title: "My orders",
  description: "Orders and payment status connected to your Bechedaw account.",
};

function OrdersFallback() {
  return (
    <div aria-hidden="true" className="mx-auto w-full max-w-4xl">
      <div className="h-8 w-40 animate-pulse rounded bg-zinc-200" />
      <div className="mt-3 h-4 w-96 max-w-full animate-pulse rounded bg-zinc-200" />
      <div className="mt-6 h-10 w-full animate-pulse rounded-xl bg-zinc-100" />
      <div className="mt-6 space-y-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="h-24 w-full animate-pulse rounded-xl bg-zinc-100" />
        ))}
      </div>
    </div>
  );
}

/**
 * Orders destination for the account menu. The panel reads the buyer's own
 * orders from `GET /api/orders/mine` and opens Stripe Checkout through
 * `POST /api/orders/:id/checkout`; the server re-checks the session and the
 * order's ownership on every one of those calls.
 *
 * The panel reads the URL for its filter/page/checkout-return state, so it
 * sits behind Suspense (`useSearchParams` can't be prerendered).
 */
export default function OrdersPage() {
  return (
    <SellerGate require="authenticated">
      <DashboardShell>
        <Suspense fallback={<OrdersFallback />}>
          <OrdersPanel />
        </Suspense>
      </DashboardShell>
    </SellerGate>
  );
}
