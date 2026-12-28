import type { Metadata } from "next";
import { Suspense } from "react";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { ListingsBrowser, ListingsSkeleton } from "@/components/listings-browser";

export const metadata: Metadata = {
  title: "Browse listings",
  description:
    "Search approved listings on Bechedaw by title, description, category, condition, price, and location.",
};

export default function ListingsPage() {
  return (
    <>
      <Header />
      <main className="flex-1 bg-zinc-50/80">
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">
            Marketplace
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">
            Browse listings
          </h1>
          <p className="mt-2 max-w-xl text-zinc-500">
            Find approved products from sellers across the community — search, filter, and sort
            to narrow it down.
          </p>

          <Suspense fallback={<div className="mt-8"><ListingsSkeleton /></div>}>
            <div className="mt-8">
              <ListingsBrowser />
            </div>
          </Suspense>
        </section>
      </main>
      <Footer />
    </>
  );
}
