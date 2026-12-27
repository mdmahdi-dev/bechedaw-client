import Link from "next/link";
import type { CategoryIcon, Listing } from "@/lib/mock-data";
import { categoryIcons, ClockIcon, MapPinIcon, StarIcon } from "./icons";

const priceFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** Temporary gradient per category — CSS placeholder until real listing photos exist. */
const placeholderGradients: Record<CategoryIcon, string> = {
  electronics: "from-sky-100 via-cyan-50 to-emerald-50",
  furniture: "from-amber-100 via-orange-50 to-rose-50",
  vehicles: "from-slate-100 via-zinc-50 to-zinc-200",
  fashion: "from-fuchsia-100 via-pink-50 to-rose-50",
  home: "from-emerald-100 via-teal-50 to-cyan-50",
  sports: "from-lime-100 via-green-50 to-emerald-50",
  books: "from-violet-100 via-purple-50 to-indigo-50",
  gaming: "from-indigo-100 via-blue-50 to-cyan-50",
};

type ProductCardProps = {
  readonly listing: Listing;
};

export function ProductCard({ listing }: ProductCardProps) {
  const Icon = categoryIcons[listing.icon];
  const gradient = placeholderGradients[listing.icon];

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <Link
        href={`/listings/${listing.id}`}
        className="relative block focus:outline-none focus:ring-4 focus:ring-emerald-500/20"
        aria-label={`View listing: ${listing.title}`}
      >
        <div
          className={`relative flex aspect-[4/3] items-center justify-center bg-gradient-to-br ${gradient}`}
        >
          <Icon className="h-14 w-14 text-zinc-400 transition group-hover:scale-110 group-hover:text-zinc-500" />
          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-zinc-700 shadow-sm backdrop-blur">
            {listing.condition}
          </span>
          {listing.isFeatured && (
            <span className="absolute right-3 top-3 rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
              Featured
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">
          {listing.category}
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
          {priceFormatter.format(listing.price)}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
          <span className="inline-flex items-center gap-1">
            <MapPinIcon className="h-3.5 w-3.5" />
            {listing.location}
          </span>
          <span className="inline-flex items-center gap-1">
            <ClockIcon className="h-3.5 w-3.5" />
            {listing.postedAt}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-2 border-t border-zinc-100 pt-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-semibold text-emerald-700">
            {listing.sellerInitials}
          </span>
          <span className="text-xs font-medium text-zinc-600">{listing.sellerName}</span>
          <span className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-zinc-600">
            <StarIcon className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {listing.sellerRating.toFixed(1)}
          </span>
        </div>
      </div>
    </article>
  );
}
