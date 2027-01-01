"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError, fetchListings, type Listing } from "@/lib/api";
import { ArrowRightIcon } from "./icons";
import { ListingCard } from "./listing-card";

const FEATURED_LISTING_LIMIT = 4;

type LoadedListings = {
  readonly requestId: number;
  readonly listings: readonly Listing[];
};

type FailedRequest = {
  readonly requestId: number;
  readonly message: string;
};

function FeaturedListingSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-sm">
      <div className="aspect-[4/3] animate-pulse bg-zinc-100" />
      <div className="space-y-2.5 p-4">
        <div className="h-3 w-20 animate-pulse rounded bg-zinc-100" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-zinc-100" />
        <div className="h-5 w-24 animate-pulse rounded bg-zinc-100" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-zinc-100" />
      </div>
    </div>
  );
}

export function FeaturedListings() {
  const [requestId, setRequestId] = useState(0);
  const [loaded, setLoaded] = useState<LoadedListings | null>(null);
  const [failed, setFailed] = useState<FailedRequest | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetchListings(
      { sort: "newest", limit: FEATURED_LISTING_LIMIT, skip: 0 },
      controller.signal
    )
      .then((result) => setLoaded({ requestId, listings: result.listings }))
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setFailed({
          requestId,
          message:
            reason instanceof ApiError
              ? reason.message
              : "Something went wrong while loading listings.",
        });
      });

    return () => controller.abort();
  }, [requestId]);

  const listings = loaded?.requestId === requestId ? loaded.listings : null;
  const error = failed?.requestId === requestId ? failed.message : null;
  const isLoading = listings === null && error === null;

  return (
    <section id="listings" className="scroll-mt-24 bg-zinc-50/80 py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">
              Recently added
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">
              Featured listings
            </h2>
            <p className="mt-2 max-w-xl text-zinc-500">
              Recently listed approved items from sellers in the community.
            </p>
          </div>
          <Link
            href="/listings"
            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 transition hover:text-emerald-700"
          >
            Browse all listings
            <ArrowRightIcon className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
        </div>

        {isLoading && (
          <div
            aria-label="Loading featured listings"
            aria-busy="true"
            className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {Array.from({ length: FEATURED_LISTING_LIMIT }, (_, index) => (
              <FeaturedListingSkeleton key={index} />
            ))}
          </div>
        )}

        {error !== null && (
          <div
            role="alert"
            className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          >
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setRequestId((current) => current + 1)}
              className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
            >
              Try again
            </button>
          </div>
        )}

        {listings !== null && listings.length === 0 && (
          <p className="mt-10 rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-10 text-center text-sm text-zinc-500">
            There are no approved listings to feature right now. Check back soon.
          </p>
        )}

        {listings !== null && listings.length > 0 && (
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}

        <div
          id="sell"
          className="mt-12 flex scroll-mt-24 flex-col items-center justify-between gap-6 rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-600 p-8 text-white shadow-lg shadow-emerald-600/20 sm:p-10 lg:flex-row"
        >
          <div>
            <h3 className="text-2xl font-semibold tracking-tight">Have something to sell?</h3>
            <p className="mt-2 max-w-xl text-emerald-50">
              List it on Bechedaw to connect with local buyers in your community. Free for
              community meetups.
            </p>
          </div>
          <Link
            href="/sell"
            className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-white px-8 text-sm font-semibold text-emerald-700 shadow-sm transition hover:bg-emerald-50"
          >
            Start selling
          </Link>
        </div>
      </div>
    </section>
  );
}
