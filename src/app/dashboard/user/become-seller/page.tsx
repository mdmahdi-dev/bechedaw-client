import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard-shell";
import { SellerApplicationPanel } from "@/components/seller-application";
import { SellerGate } from "@/components/seller-gate";

export const metadata: Metadata = {
  title: "Become a seller",
  description: "Apply to become a seller and track your application status.",
};

/**
 * The seller application workflow inside the unified dashboard — the same
 * `SellerApplicationPanel` the `/sell` route mounts, so application state
 * stays identical across both entry points.
 */
export default function BecomeSellerPage() {
  return (
    <SellerGate require="authenticated">
      <DashboardShell>
        <div className="mx-auto w-full max-w-3xl">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Become a seller</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Apply to open your store, then track the review right here.
          </p>
          <div className="mt-6">
            <SellerApplicationPanel />
          </div>
        </div>
      </DashboardShell>
    </SellerGate>
  );
}
