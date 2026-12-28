import type { Metadata } from "next";
import { SellerGate } from "@/components/seller-gate";
import { SellerApplicationPanel } from "@/components/seller-application";

export const metadata: Metadata = {
  title: "Sell on Bechedaw",
  description: "Apply to become a seller and track your application status.",
};

/**
 * Application form for buyers + status tracking for applicants. The gate
 * handles 401 (→ /login) and renders the panel with the current user.
 */
export default function SellPage() {
  return (
    <SellerGate require="authenticated">
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Sell on Bechedaw</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Apply to open your store, then track the review right here.
        </p>
        <div className="mt-6">
          <SellerApplicationPanel />
        </div>
      </div>
    </SellerGate>
  );
}
