import Link from "next/link";
import type { Listing } from "@/lib/api";
import { categoryVisuals, categoryLabel, conditionLabel, formatPrice, formatRelativeTime } from "@/lib/browse";
import { ClockIcon, MapPinIcon } from "./icons";

type ListingCardProps = {
  readonly listing: Listing;
};

/**
 * Card for a real listing returned by `GET /api/listings`.
 *
 * Shows the first photo when the seller uploaded one, otherwise the
 * temporary category gradient used across the homepage.
 */
export function ListingCard({ listing }: ListingCardProps) {
  const { icon: Icon, gradient } = categoryVisuals[listing.category];
  const photo = listing.images[0];

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <Link
        href={`/listings/${listing.id}`}
        className="relative block focus:outline-none focus:ring-4 focus:ring-emerald-500/20"
        aria-label={`View listing: ${listing.title}`}
      >
        <div
          className={`relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-gradient-to-br ${gradient}`}
        >
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- seller photos are absolute URLs from the API, unconfigured for next/image
            <img
              src={photo}
              alt={listing.title}
              loading="lazy"
              className="h-full w-full object-cover transition group-hover:scale-105"
            />
          ) : (
            <Icon className="h-14 w-14 text-zinc-400 transition group-hover:scale-110 group-hover:text-zinc-500" />
          )}
          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-zinc-700 shadow-sm backdrop-blur">
            {conditionLabel(listing.condition)}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">
          {categoryLabel(listing.category)}
        </p>
        <h3 className="mt-1.5 line-clamp-2 text-sm font-semibold text-zinc-900 sm:text-base">
          <Link
            href={`/listings/${listing.id}`}
            className="transition group-hover:text-emerald-700"
          >
            {listing.title}
          </Link>
        </h3>
        <p className="mt-2 text-xl font-semibold text-emerald-600">
          {formatPrice(listing.price)}
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 text-xs text-zinc-500">
          <span className="inline-flex items-center gap-1">
            <MapPinIcon className="h-3.5 w-3.5" />
            {listing.location}
          </span>
          <span className="inline-flex items-center gap-1">
            <ClockIcon className="h-3.5 w-3.5" />
            {formatRelativeTime(listing.createdAt)}
          </span>
        </div>
      </div>
    </article>
  );
}
