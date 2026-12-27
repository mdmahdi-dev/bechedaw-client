import Link from "next/link";
import { SearchIcon, SparklesIcon } from "./icons";

const quickSearches: readonly string[] = ["iPhone", "Sofa", "Bike", "PS5", "Camera"];

const stats: readonly { readonly value: string; readonly label: string }[] = [
  { value: "12,500+", label: "Live listings" },
  { value: "8,400+", label: "Community members" },
  { value: "4.9/5", label: "Average seller rating" },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-white">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-emerald-100/80 blur-3xl" />
        <div className="absolute -left-24 top-40 h-80 w-80 rounded-full bg-teal-100/70 blur-3xl" />
        <div className="absolute bottom-0 left-1/2 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-emerald-50 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 lg:px-8 lg:pb-24 lg:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-xs font-medium text-emerald-700">
            <SparklesIcon className="h-3.5 w-3.5" />
            Now open — join 8,400+ neighbors
          </span>

          <h1 className="mt-6 text-4xl font-semibold tracking-tight text-zinc-900 sm:text-5xl lg:text-6xl lg:leading-[1.1]">
            Buy and sell <span className="text-emerald-600">locally</span>, the modern way.
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-zinc-600 sm:text-lg">
            Bechedaw brings neighbors together to trade great finds — furniture, electronics,
            bikes, fashion, and more. Discover listings nearby, chat directly with sellers, and
            meet up with confidence.
          </p>

          <form
            action="/"
            method="get"
            className="mx-auto mt-8 flex max-w-2xl flex-col gap-3 sm:flex-row"
          >
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                name="q"
                placeholder="What are you looking for today?"
                aria-label="Search the marketplace"
                className="h-14 w-full rounded-2xl border border-zinc-200 bg-white pl-12 pr-4 text-base text-zinc-900 shadow-lg shadow-zinc-900/5 transition placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
              />
            </div>
            <button
              type="submit"
              className="h-14 shrink-0 rounded-2xl bg-emerald-600 px-8 text-base font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700"
            >
              Search
            </button>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm">
            <span className="text-zinc-500">Popular:</span>
            {quickSearches.map((term) => (
              <Link
                key={term}
                href="/#listings"
                className="rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-zinc-600 transition hover:border-emerald-300 hover:text-emerald-700"
              >
                {term}
              </Link>
            ))}
          </div>
        </div>

        <dl className="mx-auto mt-14 grid max-w-2xl grid-cols-3 divide-x divide-zinc-200 rounded-2xl border border-zinc-200/70 bg-white/70 py-6 shadow-sm backdrop-blur">
          {stats.map((stat) => (
            <div key={stat.label} className="px-4 text-center">
              <dt className="sr-only">{stat.label}</dt>
              <dd>
                <span className="block text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
                  {stat.value}
                </span>
                <span className="mt-1 block text-xs text-zinc-500 sm:text-sm">{stat.label}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
