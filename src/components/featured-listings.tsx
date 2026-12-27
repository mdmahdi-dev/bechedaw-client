import Link from "next/link";
import { featuredListings } from "@/lib/mock-data";
import { ArrowRightIcon } from "./icons";
import { ProductCard } from "./product-card";

export function FeaturedListings() {
  return (
    <section id="listings" className="scroll-mt-24 bg-zinc-50/80 py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">
              Fresh near you
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">
              Featured listings
            </h2>
            <p className="mt-2 max-w-xl text-zinc-500">
              Hand-picked deals from sellers in the community, updated daily.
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

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredListings.map((listing) => (
            <ProductCard key={listing.id} listing={listing} />
          ))}
        </div>

        <div
          id="sell"
          className="mt-12 flex scroll-mt-24 flex-col items-center justify-between gap-6 rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-600 p-8 text-white shadow-lg shadow-emerald-600/20 sm:p-10 lg:flex-row"
        >
          <div>
            <h3 className="text-2xl font-semibold tracking-tight">Have something to sell?</h3>
            <p className="mt-2 max-w-xl text-emerald-50">
              List it on Bechedaw and reach thousands of local buyers in minutes. Free for
              community meetups.
            </p>
          </div>
          <Link
            href="/register"
            className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-white px-8 text-sm font-semibold text-emerald-700 shadow-sm transition hover:bg-emerald-50"
          >
            Start selling
          </Link>
        </div>
      </div>
    </section>
  );
}
