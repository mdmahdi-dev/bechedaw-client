import type { Metadata } from "next";
import { Suspense } from "react";
import { SellerGate } from "@/components/seller-gate";
import { AdminDashboard } from "@/components/admin-dashboard";

export const metadata: Metadata = {
  title: "Admin dashboard",
  description: "Review seller applications and moderate submitted listings.",
};

function AdminFallback() {
  return (
    <div aria-hidden="true" className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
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
 * Admin home base, visible only to `role: "admin"` (the server enforces the
 * same rule on every request — this gate is UX). `AdminDashboard` reads the
 * URL for its tab/status/page state, so it sits behind Suspense
 * (useSearchParams can't be prerendered).
 */
export default function AdminPage() {
  return (
    <SellerGate require="admin">
      <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <Suspense fallback={<AdminFallback />}>
          <AdminDashboard />
        </Suspense>
      </div>
    </SellerGate>
  );
}
