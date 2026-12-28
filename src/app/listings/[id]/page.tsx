import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { ApiError, fetchListing, type Listing } from "@/lib/api";
import { ListingDetail } from "@/components/listing-detail";

type Props = {
  readonly params: Promise<{ id: string }>;
};

/** Deduplicates the detail fetch between generateMetadata and the page. */
const getListing = cache(fetchListing);

/**
 * Loads a listing, mapping "malformed id" (400) and "missing or not
 * approved" (404) to the not-found UI; anything else propagates to the
 * segment's error boundary.
 */
async function loadListing(id: string): Promise<Listing> {
  try {
    return await getListing(id);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 400 || error.status === 404)) {
      notFound();
    }
    throw error;
  }
}

/** Single-line description for meta tags and link previews. */
function excerpt(text: string, maxLength = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 1).trimEnd()}…`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    const listing = await getListing(id);
    return {
      title: listing.title,
      description: excerpt(listing.description),
      openGraph: {
        title: listing.title,
        description: excerpt(listing.description),
        type: "website",
      },
    };
  } catch (error) {
    // ApiError (404/400/network) falls back to generic metadata — the page
    // itself renders the accurate not-found or error state. Anything else
    // must propagate to the error boundary.
    if (!(error instanceof ApiError)) throw error;
    return { title: "Listing details" };
  }
}

export default async function ListingPage({ params }: Props) {
  const { id } = await params;
  const listing = await loadListing(id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <ListingDetail listing={listing} />
    </div>
  );
}
