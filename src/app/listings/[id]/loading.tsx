/**
 * Instant skeleton shown while `GET /api/listings/:id` streams in.
 * Renders inside the listings layout, so the header and footer stay up.
 */
export default function ListingLoading() {
  return (
    <div
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      aria-hidden="true"
    >
      <div className="h-4 w-52 animate-pulse rounded bg-zinc-200" />

      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="aspect-[4/3] animate-pulse rounded-2xl border border-zinc-200/80 bg-zinc-200/70" />

        <div className="space-y-4">
          <div className="h-4 w-28 animate-pulse rounded bg-zinc-200" />
          <div className="h-9 w-3/4 animate-pulse rounded bg-zinc-200" />
          <div className="h-9 w-32 animate-pulse rounded bg-zinc-200" />
          <div className="h-4 w-52 animate-pulse rounded bg-zinc-200" />
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm">
            <div className="h-4 w-32 animate-pulse rounded bg-zinc-100" />
            <div className="mt-4 space-y-2.5">
              <div className="h-3 w-full animate-pulse rounded bg-zinc-100" />
              <div className="h-3 w-5/6 animate-pulse rounded bg-zinc-100" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-zinc-100" />
            </div>
          </div>
          <div className="h-28 w-full animate-pulse rounded-2xl bg-zinc-100" />
        </div>
      </div>
    </div>
  );
}
