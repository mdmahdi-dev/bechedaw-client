import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminDashboard } from "@/components/admin-dashboard";
import { DashboardShell } from "@/components/dashboard-shell";
import { SellerGate } from "@/components/seller-gate";

export const metadata: Metadata = {
  title: "Admin dashboard",
  description: "Review seller applications and moderate submitted listings.",
};

function AdminFallback() {
  return (
    <div aria-hidden="true" className="mx-auto w-full max-w-5xl">
      <div className="h-8 w-56 animate-pulse rounded bg-zinc-200" />
      <div className="mt-3 h-4 w-96 max-w-full animate-pulse rounded bg-zinc-200" />
      <div className="mt-8 h-10 w-full animate-pulse rounded bg-zinc-100" />
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-24 animate-pulse rounded-xl bg-zinc-100" />
        ))}
      </div>
    </div>
  );
}

/**
 * Unified-dashboard home for administrators: the existing
 * `AdminDashboard` inside the shared shell (same gate as `/admin` — the
 * server enforces the role again on every request). Tab/status state
 * lives in the URL, so the dashboard sits behind Suspense.
 */
export default function AdminDashboardPage() {
  return (
    <SellerGate require="admin">
      <DashboardShell>
        <div className="mx-auto w-full max-w-5xl">
          <Suspense fallback={<AdminFallback />}>
            <AdminDashboard />
          </Suspense>
        </div>
      </DashboardShell>
    </SellerGate>
  );
}
