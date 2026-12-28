import Link from "next/link";

/** Global 404 — also the target of the Proxy rewrite for malformed listing ids. */
export default function NotFound() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-14">
      <div className="mx-auto max-w-lg rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">404</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900">
          Page not found
        </h1>
        <p className="mt-2 text-sm leading-6 text-zinc-500">
          The page you’re looking for doesn’t exist or may have been moved.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/listings"
            className="inline-flex h-10 items-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/30"
          >
            Browse listings
          </Link>
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-full border border-zinc-200 bg-white px-5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50"
          >
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
