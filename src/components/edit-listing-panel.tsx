"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, fetchMyListings, type Listing } from "@/lib/api";
import { ListingForm } from "@/components/listing-form";

type Phase =
  | { readonly kind: "loading" }
  | { readonly kind: "missing" }
  | { readonly kind: "error"; readonly message: string }
  | { readonly kind: "ready"; readonly listing: Listing };

/**
 * Edit form loader. There is no single-listing owner endpoint, so the
 * listing comes from `GET /api/listings/mine?limit=100` and is matched
 * client-side; anything not found is the seller's own 404 state.
 */
export function EditListingPanel({ id }: { readonly id: string }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    fetchMyListings({ limit: 100, skip: 0 }, controller.signal)
      .then((result) => {
        const listing = result.listings.find((item) => item.id === id);
        if (listing) setPhase({ kind: "ready", listing });
        else setPhase({ kind: "missing" });
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        if (reason instanceof ApiError && reason.status === 404) {
          setPhase({ kind: "missing" });
          return;
        }
        setPhase({
          kind: "error",
          message:
            reason instanceof ApiError
              ? reason.message
              : "Something went wrong while loading the listing.",
        });
      });

    return () => controller.abort();
  }, [id, retryToken]);

  if (phase.kind === "loading") {
    return (
      <div aria-hidden="true" className="space-y-4">
        <div className="h-4 w-full animate-pulse rounded bg-zinc-200" />
        <div className="h-32 w-full animate-pulse rounded-xl bg-zinc-100" />
        <div className="h-40 w-full animate-pulse rounded-xl bg-zinc-100" />
      </div>
    );
  }

  if (phase.kind === "missing") {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
        <h2 className="text-base font-semibold text-zinc-900">Listing not found</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-500">
          This listing doesn&apos;t exist, or it isn&apos;t one of yours.
        </p>
        <Link
          href="/sell/dashboard"
          className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-700"
        >
          Back to dashboard
        </Link>
      </div>
    );
  }

  if (phase.kind === "error") {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p>{phase.message}</p>
          <button
            type="button"
            onClick={() => setRetryToken((token) => token + 1)}
            className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <ListingForm
      mode="edit"
      initial={phase.listing}
      onSaved={() => router.push("/sell/dashboard?notice=updated")}
      onCancel={() => router.push("/sell/dashboard")}
    />
  );
}
