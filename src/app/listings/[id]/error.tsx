"use client";

import Link from "next/link";
import { useEffect } from "react";

type ListingErrorProps = {
  readonly error: Error & { readonly digest?: string };
  readonly retry: () => void;
};

/** Segment error boundary — shown when the listing request fails outright. */
export default function ListingError({ error, retry }: ListingErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div
        role="alert"
        className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-red-50 p-6 text-center sm:p-8"
      >
        <h1 className="text-lg font-semibold text-red-800">Couldn’t load this listing</h1>
        <p className="mt-2 text-sm leading-6 text-red-700">
          {error.message || "Something went wrong while loading the listing."}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={retry}
            className="inline-flex h-10 items-center rounded-full bg-red-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 focus:outline-none focus:ring-4 focus:ring-red-500/30"
          >
            Try again
          </button>
          <Link
            href="/listings"
            className="inline-flex h-10 items-center rounded-full border border-red-200 bg-white px-5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
          >
            Back to listings
          </Link>
        </div>
      </div>
    </div>
  );
}
