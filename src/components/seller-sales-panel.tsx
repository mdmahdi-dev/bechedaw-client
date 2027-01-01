"use client";

import { useEffect, useState } from "react";
import {
  ApiError,
  fetchSellerSales,
  updateSellerOrderStatus,
  type OrderStatus,
  type SellerSalesOrder,
  type SellerSalesPage,
} from "@/lib/api";

const PAGE_SIZE = 10;

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Awaiting payment",
  paid: "Awaiting shipment",
  shipped: "Shipped",
  delivered: "Delivered",
  payment_failed: "Payment failed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

function paymentStatusLabel(status: OrderStatus): string {
  if (status === "paid" || status === "shipped" || status === "delivered") return "Paid";
  if (status === "payment_failed") return "Failed";
  if (status === "cancelled") return "Cancelled";
  if (status === "refunded") return "Refunded";
  return "Pending";
}

function formatAmount(amountCents: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: 2,
  }).format(amountCents / 100);
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  });
}

type LoadState =
  | { readonly phase: "loading" }
  | { readonly phase: "error"; readonly message: string }
  | { readonly phase: "ready"; readonly sales: SellerSalesPage };

type KeyedLoadState = LoadState & { readonly key: string };

function LoadingSales() {
  return (
    <div aria-hidden="true" className="mt-6 space-y-3">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="h-36 animate-pulse rounded-2xl bg-zinc-100" />
      ))}
    </div>
  );
}

function SalesOrder({ order, busy, onUpdate }: {
  readonly order: SellerSalesOrder;
  readonly busy: boolean;
  readonly onUpdate: (order: SellerSalesOrder, status: "shipped" | "delivered") => void;
}) {
  const nextStatus =
    order.status === "paid" ? "shipped" : order.status === "shipped" ? "delivered" : null;

  return (
    <li className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">Listing</p>
          <h2 className="mt-1 font-semibold text-zinc-900">{order.listingSnapshot.title}</h2>
          <p className="mt-1 text-sm text-zinc-500">{order.listingSnapshot.location}</p>
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Buyer</p>
            <p className="mt-1 text-sm font-medium text-zinc-800">{order.buyer.name}</p>
            {order.buyer.email ? (
              <a
                href={`mailto:${order.buyer.email}`}
                className="text-sm text-emerald-700 hover:underline"
              >
                {order.buyer.email}
              </a>
            ) : (
              <p className="text-sm text-zinc-500">Email unavailable</p>
            )}
          </div>
        </div>

        <div className="min-w-40">
          <p className="text-xl font-bold text-zinc-900">
            {formatAmount(order.amountCents, order.currency)}
          </p>
          <p className="mt-2 text-xs text-zinc-500">
            Payment: <span className="font-semibold text-zinc-700">{paymentStatusLabel(order.status)}</span>
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Order: <span className="font-semibold text-zinc-700">{ORDER_STATUS_LABELS[order.status]}</span>
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3">
        <div className="space-y-1 text-xs text-zinc-500">
          <p>Ordered {formatDate(order.createdAt)}</p>
          <p>Payment received {formatDate(order.paidAt)}</p>
        </div>
        {nextStatus && (
          <button
            type="button"
            onClick={() => onUpdate(order, nextStatus)}
            disabled={busy}
            className="inline-flex h-9 items-center justify-center rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy
              ? "Updating…"
              : nextStatus === "shipped"
                ? "Mark as shipped"
                : "Mark delivered"}
          </button>
        )}
      </div>
    </li>
  );
}

export function SellerSalesPanel() {
  const [page, setPage] = useState(0);
  const [retryToken, setRetryToken] = useState(0);
  const [loaded, setLoaded] = useState<KeyedLoadState | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const requestKey = `${page}|${retryToken}`;

  useEffect(() => {
    const controller = new AbortController();
    fetchSellerSales({ limit: PAGE_SIZE, skip: page * PAGE_SIZE }, controller.signal)
      .then((sales) => setLoaded({ key: requestKey, phase: "ready", sales }))
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setLoaded({
          key: requestKey,
          phase: "error",
          message:
            reason instanceof ApiError
              ? reason.message
              : "Something went wrong while loading sales.",
        });
      });
    return () => controller.abort();
  }, [page, requestKey]);

  const state: LoadState =
    loaded?.key === requestKey ? loaded : { phase: "loading" };

  async function handleUpdate(order: SellerSalesOrder, status: "shipped" | "delivered") {
    if (updatingId !== null) return;
    setUpdatingId(order.id);
    setActionError(null);
    try {
      await updateSellerOrderStatus(order.id, status);
      setRetryToken((token) => token + 1);
    } catch (reason) {
      setActionError(
        reason instanceof ApiError
          ? reason.message
          : "Unable to update this order right now."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">Seller</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900">My Sales</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Orders placed for your listings. Payment status is confirmed by the marketplace.
        </p>
      </div>

      {actionError && (
        <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {actionError}
        </div>
      )}

      {state.phase === "loading" && <LoadingSales />}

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

      {state.phase === "ready" && state.sales.items.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
          <h2 className="font-semibold text-zinc-900">
            {page === 0 ? "No sales yet" : "No orders on this page"}
          </h2>
          <p className="mt-2 text-sm text-zinc-500">
            Orders for your listings will appear here.
          </p>
        </div>
      )}

      {state.phase === "ready" && state.sales.items.length > 0 && (
        <ul className="mt-6 space-y-3">
          {state.sales.items.map((order) => (
            <SalesOrder
              key={order.id}
              order={order}
              busy={updatingId === order.id}
              onUpdate={(selectedOrder, status) => void handleUpdate(selectedOrder, status)}
            />
          ))}
        </ul>
      )}

      {state.phase === "ready" && (state.sales.items.length > 0 || page > 0) && (
        <nav aria-label="Sales pagination" className="mt-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(0, current - 1))}
            disabled={page === 0}
            className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            ← Previous
          </button>
          <span className="text-xs font-medium text-zinc-500">Page {page + 1}</span>
          <button
            type="button"
            onClick={() => setPage((current) => current + 1)}
            disabled={!state.sales.hasMore}
            className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next →
          </button>
        </nav>
      )}
    </div>
  );
}
