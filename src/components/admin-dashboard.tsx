"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSellerUser } from "@/components/seller-gate";
import { AdminStatsPanel } from "@/components/admin-stats";
import { AdminApplications } from "@/components/admin-applications";
import { AdminListings } from "@/components/admin-listings";

type Tab = "overview" | "applications" | "listings";

const TABS: ReadonlyArray<{ readonly value: Tab; readonly label: string }> = [
  { value: "overview", label: "Overview" },
  { value: "applications", label: "Seller applications" },
  { value: "listings", label: "Listings" },
];

/** Absent or unknown `tab` means the overview. */
function parseTab(raw: string | null): Tab {
  return raw === "applications" || raw === "listings" ? raw : "overview";
}

/**
 * Admin dashboard body: a header, three tabs, and the active tab's panel.
 *
 * Tab state lives in the URL (`?tab=`, plus `status`/`page` owned by the
 * queue panels) so every view is linkable. Switching tabs drops the queue
 * params — each queue then falls back to its default `pending` filter.
 */
export function AdminDashboard() {
  const { name: userName } = useSellerUser();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const tab = parseTab(searchParams.get("tab"));

  /**
   * Replaces the URL with exactly `tab` + optional `status`, dropping
   * `page` and any other queue state that no longer applies. Preserves
   * whichever route mounts this dashboard (`/admin` or `/dashboard/admin`).
   */
  const navigate = useCallback(
    (nextTab: Tab, status?: string) => {
      const params = new URLSearchParams();
      if (nextTab !== "overview") params.set("tab", nextTab);
      if (status) params.set("status", status);
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname);
    },
    [pathname, router]
  );

  return (
    <div>
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Admin dashboard</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Welcome back, {userName}. Review seller applications and moderate listings before they
          go live.
        </p>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="mt-6 flex flex-wrap gap-2 border-b border-zinc-200"
      >
        {TABS.map((entry) => {
          const active = entry.value === tab;
          return (
            <button
              key={entry.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => navigate(entry.value)}
              className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                active
                  ? "border-emerald-600 text-emerald-700"
                  : "border-transparent text-zinc-500 hover:text-zinc-800"
              }`}
            >
              {entry.label}
            </button>
          );
        })}
      </div>

      {/* Active panel */}
      <div className="mt-6">
        {tab === "overview" ? (
          <AdminStatsPanel onOpenQueue={(queue, status) => navigate(queue, status)} />
        ) : tab === "applications" ? (
          <AdminApplications />
        ) : (
          <AdminListings />
        )}
      </div>
    </div>
  );
}
