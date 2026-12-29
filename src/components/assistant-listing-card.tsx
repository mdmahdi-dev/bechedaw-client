import Link from "next/link";
import type { AssistantListing } from "@/lib/api";
import {
  categoryLabel,
  categoryVisuals,
  conditionLabel,
  formatPrice,
} from "@/lib/browse";
import { MapPinIcon } from "./icons";

type AssistantListingCardProps = {
  readonly listing: AssistantListing;
};

export function AssistantListingCard({
  listing,
}: AssistantListingCardProps) {
  const { icon: Icon, gradient } = categoryVisuals[listing.category];

  return (
    <article className="overflow-hidden rounded-xl border border-zinc-200 bg-white transition hover:border-emerald-300 hover:shadow-sm">
      <Link
        href={`/listings/${listing.id}`}
        className="flex items-start gap-3 p-3 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500"
        aria-label={`View ${listing.title}, ${formatPrice(listing.price)}`}
      >
        <div
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${gradient}`}
          aria-hidden="true"
        >
          <Icon className="h-7 w-7 text-zinc-500" />
        </div>

        <div className="min-w-0 flex-1">
          <h4 className="line-clamp-2 text-sm font-semibold text-zinc-900 transition hover:text-emerald-700">
            {listing.title}
          </h4>

          <p className="mt-1 text-base font-bold text-emerald-600">
            {formatPrice(listing.price)}
          </p>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-zinc-500">
            <span>{categoryLabel(listing.category)}</span>
            <span aria-hidden="true">·</span>
            <span>{conditionLabel(listing.condition)}</span>
          </div>

          <p className="mt-1.5 flex items-center gap-1 truncate text-xs text-zinc-500">
            <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{listing.location}</span>
          </p>
        </div>

        <span className="mt-1 shrink-0 text-emerald-600" aria-hidden="true">
          <span className="text-lg">↗</span>
        </span>
      </Link>
    </article>
  );
}