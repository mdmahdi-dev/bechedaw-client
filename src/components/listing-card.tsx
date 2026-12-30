
import Link from "next/link";
import type { Listing } from "@/lib/api";
import {
  categoryVisuals,
  categoryLabel,
  conditionLabel,
  formatPrice,
  formatRelativeTime,
} from "@/lib/browse";
import { ClockIcon, MapPinIcon } from "./icons";

type ListingCardProps = {
  readonly listing: Listing;
};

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
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <Icon className="h-16 w-16 text-zinc-400" />
          )}

          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-zinc-700">
            {conditionLabel(listing.condition)}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-emerald-600">
          {categoryLabel(listing.category)}
        </p>

        <h3 className="mt-1 line-clamp-2 text-base font-semibold text-zinc-900">
          <Link href={`/listings/${listing.id}`}>
            {listing.title}
          </Link>
        </h3>

        <p className="mt-2 text-lg font-bold text-zinc-900">
          {formatPrice(listing.price)}
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-4 text-xs text-zinc-500">
          <span className="flex items-center gap-1">
            <MapPinIcon className="h-3.5 w-3.5" />
            {listing.location}
          </span>

          <span className="flex items-center gap-1">
            <ClockIcon className="h-3.5 w-3.5" />
            {formatRelativeTime(listing.createdAt)}
          </span>
        </div>
      </div>
    </article>
  );
}
