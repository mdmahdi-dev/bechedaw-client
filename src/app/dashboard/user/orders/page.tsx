import type { Metadata } from "next";
import Link from "next/link";
import { Package } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { SellerGate } from "@/components/seller-gate";

export const metadata: Metadata = {
  title: "My orders",
  description: "Orders connected to your Bechedaw account.",
};

/**
 * Orders destination for the account menu. Bechedaw has no checkout
 * backend yet, so this renders an honest empty state instead of calling
 * an API that doesn't exist.
 */
export default function OrdersPage() {
  return (
    <SellerGate require="authenticated">
      <DashboardShell>
        <div className="mx-auto w-full max-w-4xl">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">My orders</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Purchases connected to your Bechedaw account.
          </p>

          <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-500">
              <Package className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-base font-semibold text-zinc-900">No orders yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-500">
              Bechedaw is a community marketplace without online checkout — buyers and sellers
              arrange purchases directly. When orders are introduced, they will show up here.
            </p>
            <Link
              href="/listings"
              className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/30"
            >
              Browse listings
            </Link>
          </div>
        </div>
      </DashboardShell>
    </SellerGate>
  );
}
