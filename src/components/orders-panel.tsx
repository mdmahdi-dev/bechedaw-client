"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ApiError,
  fetchMyOrders,
  startCheckout,
  type Order,
  type OrderStatus,
} from "@/lib/api";
import { formatPrice } from "@/lib/browse";
import { ClockIcon, MapPinIcon } from "./icons";

const PAGE_SIZE = 10;

type StatusFilter = OrderStatus | "";

const FILTERS: ReadonlyArray<{
  readonly value: StatusFilter;
  readonly label: string;
}> = [
  { value: "", label: "All" },
  { value: "pending", label: "Awaiting payment" },
  { value: "paid", label: "Paid" },
  { value: "cancelled", label: "Cancelled" },
];

/** Label + pill colour for every order state the API can report. */
const ORDER_STATUS: Record<
  OrderStatus,
  { readonly label: string; readonly className: string; readonly dot: string }
> = {
  pending: {
    label: "Awaiting payment",
    className: "bg-amber-100 text-amber-800",
    dot: "bg-amber-500",
  },
  paid: {
    label: "Paid",
    className: "bg-emerald-100 text-emerald-700",
    dot: "bg-emerald-500",
  },
  shipped: {
    label: "Shipped",
    className: "bg-sky-100 text-sky-800",
    dot: "bg-sky-500",
  },
  delivered: {
    label: "Delivered",
    className: "bg-emerald-100 text-emerald-700",
    dot: "bg-emerald-500",
  },
  payment_failed: {
    label: "Payment failed",
    className: "bg-red-100 text-red-700",
    dot: "bg-red-500",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-zinc-100 text-zinc-600",
    dot: "bg-zinc-400",
  },
  refunded: {
    label: "Refunded",
    className: "bg-zinc-100 text-zinc-600",
    dot: "bg-zinc-400",
  },
};

function OrderStatusBadge({ status }: { readonly status: OrderStatus }) {
  const style = ORDER_STATUS[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${style.className}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
      />
      {style.label}
    </span>
  );
}

/** "Jan 1, 2027, 09:19 UTC" — UTC so server render and hydration agree. */
function formatDateTime(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  })}, ${date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  })} UTC`;
}

type LoadState =
  | { readonly phase: "loading" }
  | { readonly phase: "error"; readonly message: string }
  | {
      readonly phase: "ready";
      readonly orders: readonly Order[];
      readonly hasMore: boolean;
    };

/** LoadState tagged with the query it answers, so stale responses are ignored. */
type KeyedLoadState = LoadState & { readonly key: string };

function parseFilter(raw: string | null): StatusFilter {
  const known = FILTERS.map((filter) => filter.value);
  return raw !== null && (known as readonly string[]).includes(raw)
    ? (raw as StatusFilter)
    : "";
}

/**
 * Body of `/dashboard/user/orders`: the buyer's own purchases with payment
 * status, order details, status filters, pagination, and the Stripe
 * Checkout return banners (`?payment=success|cancelled`).
 *
 * Reads `?status=`, `?page=` and `?payment=` from the URL so every view is
 * linkable; the checkout params are dropped again once the banner has been
 * shown, so a refresh does not replay it.
 */
export function OrdersPanel() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const status = parseFilter(searchParams.get("status"));
  const page = Math.max(
    0,
    Number.parseInt(searchParams.get("page") ?? "1", 10) - 1 || 0
  );
  const payment = searchParams.get("payment");
  const checkoutSessionId = searchParams.get("session_id");
  const checkoutOrderId = searchParams.get("order_id");

  const [loaded, setLoaded] = useState<KeyedLoadState | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const [checkoutId, setCheckoutId] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // Identifies which query the stored result belongs to; a mismatch means
  // we're (re)loading, so no synchronous setState is needed in the effect.
  const requestKey = `${status}|${page}|${retryToken}`;

  const load = useCallback(() => {
    const controller = new AbortController();

    fetchMyOrders({ status, limit: PAGE_SIZE, skip: page * PAGE_SIZE }, controller.signal)
      .then((result) =>
        setLoaded({
          key: requestKey,
          phase: "ready",
          orders: result.items,
          hasMore: result.hasMore,
        })
      )
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setLoaded({
          key: requestKey,
          phase: "error",
          message:
            reason instanceof ApiError
              ? reason.message
              : "Something went wrong while loading your orders.",
        });
      });

    return () => controller.abort();
  }, [requestKey, status, page]);

  const retry = useCallback(() => setRetryToken((token) => token + 1), []);

  useEffect(() => load(), [load]);

  // Stripe redirects back before the payment webhook has necessarily landed,
  // so re-read once shortly after returning — "Awaiting payment" usually
  // flips to "Paid" on its own without the buyer pressing anything.
  useEffect(() => {
    if (payment !== "success") return;
    const timer = setTimeout(() => setRetryToken((token) => token + 1), 4000);
    return () => clearTimeout(timer);
  }, [payment]);

  const setParams = useCallback(
    (changes: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value === null || value === "") params.delete(key);
        else params.set(key, value);
      }
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname);
    },
    [pathname, router, searchParams]
  );

  // A result for a different query (or none yet) reads as "loading".
  const state: LoadState =
    loaded && loaded.key === requestKey ? loaded : { phase: "loading" };

  async function handleCheckout(order: Order) {
    if (checkoutId !== null) return;
    setCheckoutError(null);
    setCheckoutId(order.id);
    try {
      const { checkoutUrl } = await startCheckout(order.id);
      window.location.assign(checkoutUrl);
    } catch (reason) {
      setCheckoutId(null);
      setCheckoutError(
        reason instanceof ApiError
          ? reason.message
          : "Unable to open checkout right now. Please try again."
      );
    }
  }

  const notice =
    payment === "success"
      ? {
          tone: "success" as const,
          title: "Payment received",
          body: `Stripe confirmed your payment${checkoutSessionId ? ` (session ${checkoutSessionId.slice(0, 12)}…)` : ""}. Your order flips to “Paid” as soon as the payment webhook is processed — refresh if it still shows “Awaiting payment”.`,
        }
      : payment === "cancelled"
        ? {
            tone: "info" as const,
            title: "Checkout cancelled",
            body: checkoutOrderId
              ? "You left Stripe before paying. The order is still pending — resume it below whenever you're ready."
              : "You left Stripe before paying. Nothing was charged.",
          }
        : null;

  return (
    <div className="mx-auto w-full max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">My orders</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Purchases connected to your Bechedaw account.
        </p>
      </div>

      {/* Stripe Checkout return banner */}
      {notice && (
        <div
          role="status"
          className={`mt-5 flex flex-wrap items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
            notice.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-zinc-200 bg-zinc-50 text-zinc-700"
          }`}
        >
          <div className="min-w-0">
            <p className="font-semibold">{notice.title}</p>
            <p className="mt-1 text-xs leading-5 font-normal opacity-90">{notice.body}</p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {notice.tone === "success" && (
              <button
                type="button"
                onClick={retry}
                className="text-xs font-semibold underline-offset-2 hover:underline"
              >
                Refresh status
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                setParams({ payment: null, session_id: null, order_id: null })
              }
              className="text-xs font-semibold underline-offset-2 hover:underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Checkout failure (raised while resuming an order from this page) */}
      {checkoutError && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>{checkoutError}</p>
            <button
              type="button"
              onClick={() => setCheckoutError(null)}
              className="text-xs font-semibold underline-offset-2 hover:underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Status filter tabs */}
      <div
        role="tablist"
        aria-label="Filter orders by status"
        className="mt-6 flex flex-wrap gap-2 border-b border-zinc-200"
      >
        {FILTERS.map((filter) => {
          const active = filter.value === status;
          return (
            <button
              key={filter.value || "all"}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setParams({ status: filter.value || null, page: null })}
              className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                active
                  ? "border-emerald-600 text-emerald-700"
                  : "border-transparent text-zinc-500 hover:text-zinc-800"
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {/* Body */}
      {state.phase === "loading" ? (
        <div aria-hidden="true" className="mt-6 space-y-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="h-24 w-full animate-pulse rounded-xl bg-zinc-100" />
          ))}
        </div>
      ) : state.phase === "error" ? (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>{state.message}</p>
            <button
              type="button"
              onClick={retry}
              className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
            >
              Try again
            </button>
          </div>
        </div>
      ) : state.orders.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center">
          <h2 className="text-base font-semibold text-zinc-900">
            {page > 0
              ? "Nothing on this page"
              : status
                ? "No orders with that status"
                : "No orders yet"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-500">
            {page > 0
              ? "The last order on this page was removed — head back to see the rest."
              : status
                ? "Try another status tab to see the rest of your purchases."
                : "When you buy something on Bechedaw it shows up here with its payment status."}
          </p>
          <Link
            href="/listings"
            className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            Browse listings
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {state.orders.map((order) => {
            const snapshot = order.listingSnapshot;
            const isPending = order.status === "pending";
            const busy = checkoutId === order.id;

            return (
              <li key={order.id} className="rounded-xl border border-zinc-200 bg-white p-4">
                <div className="flex flex-wrap items-start gap-4">
                  {/* Thumbnail */}
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-zinc-100 bg-zinc-100">
                    {snapshot.images[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={snapshot.images[0]}
                        alt=""
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-[10px] text-zinc-400">
                        No image
                      </span>
                    )}
                  </div>

                  {/* Details */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/listings/${order.listingId}`}
                        className="truncate text-sm font-semibold text-zinc-900 hover:text-emerald-700 hover:underline"
                      >
                        {snapshot.title}
                      </Link>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-zinc-700">
                      <span>{formatPrice(order.amount)}</span>
                      <span className="flex items-center gap-1 text-xs font-normal text-zinc-400">
                        <MapPinIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        {snapshot.location}
                      </span>
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400">
                      <span className="flex items-center gap-1">
                        <ClockIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        Ordered {formatDateTime(order.createdAt)}
                      </span>
                      {order.paidAt && <span>Paid {formatDateTime(order.paidAt)}</span>}
                      {order.cancelledAt && (
                        <span>Cancelled {formatDateTime(order.cancelledAt)}</span>
                      )}
                    </p>
                    <p className="mt-1 text-[11px] text-zinc-400">
                      Order <span className="font-mono">{order.id}</span>
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    {isPending ? (
                      <button
                        type="button"
                        onClick={() => handleCheckout(order)}
                        disabled={checkoutId !== null}
                        className="inline-flex h-9 items-center justify-center rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {busy ? "Opening Stripe…" : "Complete payment"}
                      </button>
                    ) : (
                      <Link
                        href={`/listings/${order.listingId}`}
                        className="inline-flex h-9 items-center justify-center rounded-full border border-zinc-200 bg-white px-4 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
                      >
                        View listing
                      </Link>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Pagination */}
      {state.phase === "ready" && state.orders.length > 0 && (
        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setParams({ page: page > 1 ? String(page) : null })}
            disabled={page === 0}
            className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs text-zinc-500">Page {page + 1}</span>
          <button
            type="button"
            onClick={() => setParams({ page: String(page + 2) })}
            disabled={!state.hasMore}
            className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
