"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ApiError,
  deleteListing,
  fetchMyListings,
  type Listing,
  type ListingStatus,
} from "@/lib/api";
import { formatPrice } from "@/lib/browse";
import { StatusBadge } from "@/components/status-badge";
import { useSellerUser } from "@/components/seller-gate";

const PAGE_SIZE = 10;

type StatusFilter = ListingStatus | "";

const FILTERS: ReadonlyArray<{ readonly value: StatusFilter; readonly label: string }> = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

const NOTICES: Record<string, string> = {
  created: "Listing created. It's now pending review.",
  updated: "Listing saved. It's back in the review queue.",
  deleted: "Listing deleted.",
};

type LoadState =
  | { readonly phase: "loading" }
  | { readonly phase: "error"; readonly message: string }
  | {
      readonly phase: "ready";
      readonly listings: readonly Listing[];
      readonly hasMore: boolean;
    };

/** LoadState tagged with the query it answers, so stale responses are ignored. */
type KeyedLoadState = LoadState & { readonly key: string };

function parseFilter(raw: string | null): StatusFilter {
  return raw === "pending" || raw === "approved" || raw === "rejected" ? raw : "";
}

/**
 * Dashboard body: the seller's own listings with moderation status,
 * status filters, pagination, and inline delete confirmation.
 *
 * Reads `?status=`, `?page=` and `?notice=` from the URL so the view is
 * linkable; mutations redirect back with a notice banner.
 */
export function SellerDashboard() {
  const { name: userName } = useSellerUser();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const status = parseFilter(searchParams.get("status"));
  const page = Math.max(0, Number.parseInt(searchParams.get("page") ?? "1", 10) - 1 || 0);
  const notice = searchParams.get("notice");

  const [loaded, setLoaded] = useState<KeyedLoadState | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Identifies which query the stored result belongs to; a mismatch means
  // we're (re)loading, so no synchronous setState is needed in the effect.
  const requestKey = `${status}|${page}|${retryToken}`;

  useEffect(() => {
    const controller = new AbortController();

    fetchMyListings({ status, limit: PAGE_SIZE, skip: page * PAGE_SIZE }, controller.signal)
      .then((result) =>
        setLoaded({
          key: requestKey,
          phase: "ready",
          listings: result.listings,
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
              : "Something went wrong while loading your listings.",
        });
      });

    return () => controller.abort();
  }, [requestKey, status, page]);

  // A result for a different query (or none yet) reads as "loading".
  const state: LoadState = loaded && loaded.key === requestKey ? loaded : { phase: "loading" };

  // Auto-hide the notice banner after a few seconds.
  useEffect(() => {
    if (!notice) return;
    dismissTimer.current = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("notice");
      const query = params.toString();
      // Preserves whichever route mounts this dashboard (`/sell/dashboard`
      // or `/dashboard/seller`).
      router.replace(query ? `${pathname}?${query}` : pathname);
    }, 6000);
    return () => {
      if (dismissTimer.current) clearTimeout(dismissTimer.current);
    };
  }, [notice, pathname, router, searchParams]);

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

  async function handleDelete(listing: Listing) {
    setDeleteError(null);
    setDeletingId(listing.id);
    try {
      await deleteListing(listing.id);
      setConfirmId(null);
      // Drop the row locally; a refetch keeps counts honest if the page
      // becomes short (e.g. last row of a page).
      setRetryToken((token) => token + 1);
    } catch (reason: unknown) {
      setDeleteError(
        reason instanceof ApiError ? reason.message : "Unable to delete the listing right now."
      );
      setConfirmId(null);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Seller dashboard</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Welcome back, {userName}. Manage your listings and track their moderation status.
          </p>
        </div>
        <Link
          href="/sell/listings/new"
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/30"
        >
          + New listing
        </Link>
      </div>

      {/* Notice banner */}
      {notice && NOTICES[notice] && (
        <div
          role="status"
          className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"
        >
          <p>{NOTICES[notice]}</p>
          <button
            type="button"
            onClick={() => setParams({ notice: null })}
            className="text-xs font-semibold text-emerald-600 underline-offset-2 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Delete error */}
      {deleteError && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {deleteError}
        </div>
      )}

      {/* Status filter tabs */}
      <div
        role="tablist"
        aria-label="Filter listings by status"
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
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-20 w-full animate-pulse rounded-xl bg-zinc-100" />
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
              onClick={() => setRetryToken((token) => token + 1)}
              className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
            >
              Try again
            </button>
          </div>
        </div>
      ) : state.listings.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center">
          <h2 className="text-base font-semibold text-zinc-900">
            {page > 0
              ? "Nothing on this page"
              : status
                ? `No ${status} listings`
                : "No listings yet"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-500">
            {page > 0
              ? "The last item on this page was removed — head back to see the rest."
              : status
                ? "Try another status tab, or create a listing to get started."
                : "Create your first listing and it will appear here while it waits for review."}
          </p>
          {page === 0 && (
            <Link
              href="/sell/listings/new"
              className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              Create a listing
            </Link>
          )}
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {state.listings.map((listing) => (
            <li key={listing.id} className="rounded-xl border border-zinc-200 bg-white p-4">
              <div className="flex flex-wrap items-start gap-4">
                {/* Thumbnail */}
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-zinc-100 bg-zinc-100">
                  {listing.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={listing.images[0]}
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
                      href={`/listings/${listing.id}`}
                      className="truncate text-sm font-semibold text-zinc-900 hover:text-emerald-700 hover:underline"
                    >
                      {listing.title}
                    </Link>
                    <StatusBadge status={listing.status} />
                  </div>
                  <p className="mt-1 text-sm font-medium text-zinc-700">
                    {formatPrice(listing.price)}
                    <span className="ml-2 text-xs font-normal text-zinc-400">
                      {listing.location}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Created {formatDateShort(listing.createdAt)}
                    {listing.reviewedAt && ` · Reviewed ${formatDateShort(listing.reviewedAt)}`}
                  </p>
                  {listing.status === "rejected" && listing.reviewNote && (
                    <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs leading-5 text-red-700">
                      <span className="font-semibold">Moderator note: </span>
                      {listing.reviewNote}
                    </p>
                  )}
                  {listing.status === "approved" && listing.reviewNote && (
                    <p className="mt-2 rounded-lg bg-zinc-50 px-3 py-2 text-xs leading-5 text-zinc-600">
                      <span className="font-medium">Moderator note: </span>
                      {listing.reviewNote}
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/sell/listings/${listing.id}/edit`}
                    className="rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError(null);
                      setConfirmId(confirmId === listing.id ? null : listing.id);
                    }}
                    className="rounded-full border border-red-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {/* Inline delete confirmation */}
              {confirmId === listing.id && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-100 bg-red-50 px-3 py-2.5">
                  <p className="text-xs font-medium text-red-700">
                    Delete “{listing.title}”? This can&apos;t be undone.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmId(null)}
                      disabled={deletingId === listing.id}
                      className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-50 disabled:opacity-60"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(listing)}
                      disabled={deletingId === listing.id}
                      className="rounded-full bg-red-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {deletingId === listing.id ? "Deleting…" : "Yes, delete"}
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Pagination — also shown on an emptied page > 0 so you can go back */}
      {state.phase === "ready" && (state.listings.length > 0 || page > 0) && (
        <nav
          aria-label="Pagination"
          className="mt-6 flex items-center justify-between gap-3"
        >
          <button
            type="button"
            onClick={() => setParams({ page: page > 0 ? String(page) : null })}
            disabled={page === 0}
            className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            ← Previous
          </button>
          <span className="text-xs font-medium text-zinc-500">Page {page + 1}</span>
          <button
            type="button"
            onClick={() => setParams({ page: String(page + 2) })}
            disabled={!state.hasMore}
            className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next →
          </button>
        </nav>
      )}
    </div>
  );
}

/** Compact date for dense dashboard rows (UTC-safe, no time component). */
function formatDateShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}
