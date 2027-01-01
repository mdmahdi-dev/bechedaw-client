"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError, fetchSellerSales, type SellerSalesPage } from "@/lib/api";
import { useSellerUser } from "./seller-gate";

type LoadState =
  | { readonly phase: "loading" }
  | { readonly phase: "error"; readonly message: string }
  | { readonly phase: "ready"; readonly sales: SellerSalesPage };

function formatRevenue(amountCents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amountCents / 100);
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function StatCard({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-2 text-2xl font-bold tracking-tight text-zinc-900">{value}</p>
    </div>
  );
}

export function SellerOverview() {
  const user = useSellerUser();
  const [retryToken, setRetryToken] = useState(0);
  const [loaded, setLoaded] = useState<(LoadState & { readonly key: number }) | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchSellerSales({ limit: 5, skip: 0 }, controller.signal)
      .then((sales) => setLoaded({ key: retryToken, phase: "ready", sales }))
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setLoaded({
          key: retryToken,
          phase: "error",
          message:
            reason instanceof ApiError
              ? reason.message
              : "Something went wrong while loading your seller overview.",
        });
      });
    return () => controller.abort();
  }, [retryToken]);

  const state: LoadState =
    loaded?.key === retryToken ? loaded : { phase: "loading" };
  const firstName = user.name.trim().split(/\s+/)[0] ?? user.name;

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">Seller</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">Your seller activity at a glance.</p>
        </div>
        <Link
          href="/sell/listings/new"
          className="inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          + New listing
        </Link>
      </div>

      {state.phase === "loading" && (
        <div aria-hidden="true" className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-24 animate-pulse rounded-2xl bg-zinc-100" />
          ))}
        </div>
      )}

      {state.phase === "error" && (
        <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>{state.message}</p>
            <button
              type="button"
              onClick={() => setRetryToken((token) => token + 1)}
              className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {state.phase === "ready" && (
        <>
          <section aria-label="Seller statistics" className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total listings" value={String(state.sales.summary.totalListings)} />
            <StatCard label="Total orders" value={String(state.sales.summary.totalOrders)} />
            <StatCard
              label="Paid sales revenue"
              value={formatRevenue(state.sales.summary.totalRevenueCents)}
            />
            <StatCard
              label="Pending shipments"
              value={String(state.sales.summary.pendingShipments)}
            />
          </section>

          <section className="mt-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-zinc-900">Recent orders</h2>
                <p className="mt-0.5 text-sm text-zinc-500">The latest orders for your listings.</p>
              </div>
              <Link
                href="/dashboard/seller/sales"
                className="text-sm font-semibold text-emerald-700 hover:underline"
              >
                View all sales
              </Link>
            </div>

            {state.sales.items.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-10 text-center text-sm text-zinc-500">
                No orders received yet.
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-zinc-100 rounded-2xl border border-zinc-200 bg-white px-4">
                {state.sales.items.map((order) => (
                  <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-zinc-900">
                        {order.listingSnapshot.title}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">
                        {order.buyer.name} · {formatDate(order.createdAt)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-zinc-900">
                        {formatRevenue(order.amountCents)}
                      </p>
                      <p className="mt-1 text-xs capitalize text-zinc-500">
                        {order.status.replaceAll("_", " ")}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
