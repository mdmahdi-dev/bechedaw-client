import Link from "next/link";
import { categories } from "@/lib/mock-data";
import { ArrowRightIcon, categoryIcons } from "./icons";

export function Categories() {
  return (
    <section id="categories" className="scroll-mt-24 bg-white py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">
              Browse
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">
              Shop by category
            </h2>
            <p className="mt-2 max-w-xl text-zinc-500">
              From electronics to furniture — find what you need in seconds.
            </p>
          </div>
          <Link
            href="/#listings"
            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 transition hover:text-emerald-700"
          >
            View all categories
            <ArrowRightIcon className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {categories.map((category) => {
            const Icon = categoryIcons[category.icon];
            return (
              <Link
                key={category.id}
                href="/#listings"
                className="group rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
              >
                <span className="inline-flex rounded-xl bg-emerald-50 p-3 text-emerald-600 transition group-hover:bg-emerald-600 group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <p className="mt-4 text-sm font-semibold text-zinc-900">{category.name}</p>
                <p className="mt-1 text-xs text-zinc-500">
                  {category.listingCount.toLocaleString("en-US")} listings
                </p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
