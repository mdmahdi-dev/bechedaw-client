/** Skeleton shown while the edit form loads its listing. */
export default function EditListingLoading() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div aria-hidden="true" className="space-y-4">
        <div className="h-8 w-56 animate-pulse rounded bg-zinc-200" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-zinc-200" />
        <div className="h-40 w-full animate-pulse rounded-2xl bg-zinc-100" />
        <div className="h-64 w-full animate-pulse rounded-2xl bg-zinc-100" />
      </div>
    </div>
  );
}
