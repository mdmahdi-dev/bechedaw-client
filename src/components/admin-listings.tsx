"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ApiError,
  approveAdminListing,
  fetchAdminListings,
  rejectAdminListing,
  type Listing,
  type ListingStatus,
} from "@/lib/api";
import { categoryLabel, conditionLabel, formatDate, formatPrice } from "@/lib/browse";
import { StatusBadge } from "@/components/status-badge";
import { ReviewPanel } from "@/components/review-panel";

const PAGE_SIZE = 10;

const FILTERS: ReadonlyArray<{ readonly value: ListingStatus | "all"; readonly label: string }> = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
];

const EMPTY_COPY: Record<ListingStatus | "all", { readonly title: string; readonly body: string }> = {
  pending: {
    title: "Moderation queue is clear",
    body: "Every submitted listing has been reviewed. New submissions will appear here.",
  },
  approved: {
    title: "No approved listings",
    body: "Listings you approve go live in the marketplace and will be listed here.",
  },
  rejected: {
    title: "No rejected listings",
    body: "Listings you reject will be listed here together with your note.",
  },
  all: {
    title: "No listings yet",
    body: "Listings submitted by sellers will appear here for review.",
  },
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

type ReviewTarget = { readonly id: string; readonly action: "approve" | "reject" };

/** Absent or unknown `status` means the default view: the pending queue. */
function parseStatus(raw: string | null): ListingStatus | "all" {
  return raw === "approved" || raw === "rejected" || raw === "all" ? raw : "pending";
}

/**
 * Admin tab: the listing moderation queue. Status filter and page live in
 * the URL (`?tab=listings&status=&page=`); approve/reject run inline with
 * an optional note and echo the row's `updatedAt`, so a listing edited
 * after review can never be approved silently (the API answers 409).
 */
export function AdminListings() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const status = parseStatus(searchParams.get("status"));
  const page = Math.max(0, Number.parseInt(searchParams.get("page") ?? "1", 10) - 1 || 0);

  const [loaded, setLoaded] = useState<KeyedLoadState | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const [review, setReview] = useState<ReviewTarget | null>(null);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Identifies which query the stored result belongs to; a mismatch means
  // we're (re)loading, so no synchronous setState is needed in the effect.
  const requestKey = `${status}|${page}|${retryToken}`;

  useEffect(() => {
    const controller = new AbortController();

    fetchAdminListings(
      { status: status === "all" ? "" : status, limit: PAGE_SIZE, skip: page * PAGE_SIZE },
      controller.signal
    )
      .then((result) =>
        setLoaded({
          key: requestKey,
          phase: "ready",
          listings: result.items,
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
              : "Something went wrong while loading the queue.",
        });
      });

    return () => controller.abort();
  }, [requestKey, status, page]);

  // A result for a different query (or none yet) reads as "loading".
  const state: LoadState = loaded && loaded.key === requestKey ? loaded : { phase: "loading" };

  // Auto-hide the success banner after a few seconds.
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const setParams = useCallback(
    (changes: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value === null || value === "") params.delete(key);
        else params.set(key, value);
      }
      const query = params.toString();
      // Preserves whichever route mounts this queue (`/admin` or
      // `/dashboard/admin`).
      router.replace(query ? `${pathname}?${query}` : pathname);
    },
    [pathname, router, searchParams]
  );

  async function handleReview(note: string) {
    if (!review || reviewBusy) return;
    const { id, action } = review;
    // Echo the exact row we reviewed: a changed `updatedAt` makes the API
    // answer 409 instead of approving content nobody looked at.
    const reviewed = state.phase === "ready" ? state.listings.find((row) => row.id === id) : undefined;
    const input = {
      reviewNote: note,
      ...(reviewed ? { expectedUpdatedAt: reviewed.updatedAt } : {}),
    };

    setReviewBusy(true);
    setReviewError(null);
    try {
      if (action === "approve") {
        await approveAdminListing(id, input);
        setNotice("Listing approved — it's now live in the marketplace.");
      } else {
        await rejectAdminListing(id, input);
        setNotice("Listing rejected.");
      }
      setReview(null);
      setRetryToken((token) => token + 1);
    } catch (reason: unknown) {
      if (reason instanceof ApiError && reason.status === 409) {
        // Already decided by someone else, or edited after we loaded it —
        // close the panel and reload so the row reflects reality. If it is
        // still pending, reviewing again uses the fresh `updatedAt`.
        setReview(null);
        setNotice(reason.message);
        setRetryToken((token) => token + 1);
      } else {
        setReviewError(
          reason instanceof ApiError
            ? reason.message
            : "Unable to review this listing right now."
        );
      }
    } finally {
      setReviewBusy(false);
    }
  }

  const empty = EMPTY_COPY[status];

  return (
    <div>
      {/* Success banner */}
      {notice && (
        <div
          role="status"
          className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"
        >
          <p>{notice}</p>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs font-semibold text-emerald-600 underline-offset-2 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Status filter tabs */}
      <div
        role="tablist"
        aria-label="Filter listings by status"
        className="flex flex-wrap gap-2 border-b border-zinc-200"
      >
        {FILTERS.map((filter) => {
          const active = filter.value === status;
          return (
            <button
              key={filter.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setParams({ status: filter.value === "pending" ? null : filter.value, page: null })}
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
            <div key={index} className="h-28 w-full animate-pulse rounded-xl bg-zinc-100" />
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
            {page > 0 ? "Nothing on this page" : empty.title}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-500">
            {page > 0
              ? "The last item on this page was removed — head back to see the rest."
              : empty.body}
          </p>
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
                    {listing.status === "approved" ? (
                      <Link
                        href={`/listings/${listing.id}`}
                        className="truncate text-sm font-semibold text-zinc-900 hover:text-emerald-700 hover:underline"
                      >
                        {listing.title}
                      </Link>
                    ) : (
                      <p className="truncate text-sm font-semibold text-zinc-900">
                        {listing.title}
                      </p>
                    )}
                    <StatusBadge status={listing.status} />
                    {listing.images.length > 1 && (
                      <span className="text-xs text-zinc-400">{listing.images.length} photos</span>
                    )}
                  </div>

                  <p className="mt-1 text-sm font-medium text-zinc-700">
                    {formatPrice(listing.price)}
                    <span className="ml-2 text-xs font-normal text-zinc-400">
                      {categoryLabel(listing.category)} · {conditionLabel(listing.condition)} ·{" "}
                      {listing.location}
                    </span>
                  </p>

                  <p className="mt-0.5 text-xs text-zinc-400">
                    Seller {listing.sellerId.slice(0, 8)}… · Created {formatDate(listing.createdAt)}
                    {listing.reviewedAt && ` · Reviewed ${formatDate(listing.reviewedAt)}`}
                  </p>

                  <p className="mt-2 line-clamp-2 text-xs leading-5 text-zinc-500">
                    {listing.description}
                  </p>

                  {listing.reviewNote && (
                    <p
                      className={`mt-2 rounded-lg px-3 py-2 text-xs leading-5 ${
                        listing.status === "rejected"
                          ? "bg-red-50 text-red-700"
                          : "bg-zinc-50 text-zinc-600"
                      }`}
                    >
                      <span className="font-semibold">
                        {listing.status === "rejected" ? "Rejection note: " : "Review note: "}
                      </span>
                      {listing.reviewNote}
                    </p>
                  )}
                </div>
              </div>

              {/* Review actions (pending only — reviewed rows are final) */}
              {listing.status === "pending" && review?.id !== listing.id && (
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setReviewError(null);
                      setReview({ id: listing.id, action: "approve" });
                    }}
                    className="inline-flex h-9 items-center justify-center rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white transition hover:bg-emerald-700"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReviewError(null);
                      setReview({ id: listing.id, action: "reject" });
                    }}
                    className="inline-flex h-9 items-center justify-center rounded-full border border-red-200 bg-white px-4 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    Reject
                  </button>
                </div>
              )}

              {listing.status === "pending" && review?.id === listing.id && (
                <ReviewPanel
                  id={listing.id}
                  subject="listing"
                  action={review.action}
                  busy={reviewBusy}
                  error={reviewError}
                  onConfirm={handleReview}
                  onCancel={() => {
                    setReview(null);
                    setReviewError(null);
                  }}
                />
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
