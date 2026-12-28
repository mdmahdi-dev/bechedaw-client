import type { Metadata } from "next";
import { Suspense } from "react";
import { SellerGate } from "@/components/seller-gate";
import { SellerDashboard } from "@/components/seller-dashboard";

export const metadata: Metadata = {
  title: "Seller dashboard",
  description: "Manage your listings and track their moderation status.",
};

function DashboardFallback() {
  return (
    <div aria-hidden="true" className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="h-8 w-64 animate-pulse rounded bg-zinc-200" />
      <div className="mt-3 h-4 w-96 max-w-full animate-pulse rounded bg-zinc-200" />
      <div className="mt-8 h-10 w-full animate-pulse rounded bg-zinc-100" />
      <div className="mt-4 space-y-3">
        <div className="h-20 w-full animate-pulse rounded-xl bg-zinc-100" />
        <div className="h-20 w-full animate-pulse rounded-xl bg-zinc-100" />
      </div>
    </div>
  );
}

/**
 * Approved sellers' home base. `SellerDashboard` reads the URL for its
 * filter/page/notice state, so it sits behind Suspense (useSearchParams
 * can't be prerendered).
 */
export default function SellerDashboardPage() {
  return (
    <SellerGate require="seller">
      <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Suspense fallback={<DashboardFallback />}>
          <SellerDashboard />
        </Suspense>
      </div>
    </SellerGate>
  );
}
