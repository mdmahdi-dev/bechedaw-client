"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ApiError, fetchListings, type Listing, type ListingCategory, type ListingCondition, type ListingSort } from "@/lib/api";
import {
  CATEGORY_OPTIONS,
  CONDITION_OPTIONS,
  EMPTY_FILTERS,
  SORT_OPTIONS,
  activeFilterCount,
  filtersToParams,
  filtersToQuery,
  hasActiveFilters,
  priceRangeError,
  readFiltersFromQuery,
  type BrowseFilters,
  type FilterOption,
} from "@/lib/browse";
import { ListingCard } from "./listing-card";
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon, XIcon } from "./icons";

/** Listings shown per page — `fetchListings` probes one extra row internally to detect a next page. */
const PAGE_SIZE = 12;
/** Delay before a keystroke in the search box hits the API. */
const SEARCH_DEBOUNCE_MS = 400;

/* ------------------------------------------------------------------ *
 * Small field primitives
 * ------------------------------------------------------------------ */

type SelectFieldProps<T extends string> = {
  readonly id: string;
  readonly label: string;
  readonly value: T;
  readonly options: readonly FilterOption<T>[];
  readonly onChange: (value: T) => void;
};

function SelectField<T extends string>({ id, label, value, options, onChange }: SelectFieldProps<T>) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-zinc-600">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 transition focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

type TextFieldProps = {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly placeholder?: string;
  readonly inputMode?: "text" | "decimal";
  readonly onChange: (value: string) => void;
};

function TextField({ id, label, value, placeholder, inputMode, onChange }: TextFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-zinc-600">
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode={inputMode}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 transition placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * States: skeleton, empty, error
 * ------------------------------------------------------------------ */

function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-sm">
      <div className="aspect-[4/3] animate-pulse bg-zinc-100" />
      <div className="space-y-2.5 p-4">
        <div className="h-3 w-20 animate-pulse rounded bg-zinc-100" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-zinc-100" />
        <div className="h-5 w-24 animate-pulse rounded bg-zinc-100" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-zinc-100" />
      </div>
    </div>
  );
}

/** Loading placeholder for the results grid — also used as the Suspense fallback. */
export function ListingsSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="h-11 animate-pulse rounded-full bg-zinc-100" />
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-10 animate-pulse rounded-xl bg-zinc-100" />
          ))}
        </div>
      </div>
      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <SkeletonCard key={index} />
        ))}
      </div>
    </div>
  );
}

type EmptyStateProps = {
  readonly onClearFilters: () => void;
  readonly canClearFilters: boolean;
};

function EmptyState({ onClearFilters, canClearFilters }: EmptyStateProps) {
  return (
    <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100">
        <SearchIcon className="h-6 w-6 text-zinc-500" />
      </span>
      <h3 className="mt-4 text-base font-semibold text-zinc-900">No listings found</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-6 text-zinc-500">
        Nothing matches your search and filters right now. Try different keywords, widen the
        price range, or clear the filters to browse everything.
      </p>
      {canClearFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/30"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

type ErrorStateProps = {
  readonly message: string;
  readonly canRetry: boolean;
  readonly onRetry: () => void;
  readonly onClearFilters: (() => void) | null;
};

function ErrorState({ message, canRetry, onRetry, onClearFilters }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>{message}</p>
        <div className="flex items-center gap-2">
          {onClearFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="rounded-full border border-red-200 bg-white px-3.5 py-1.5 text-xs font-semibold transition hover:bg-red-100"
            >
              Clear filters
            </button>
          )}
          {canRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
            >
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Browser
 * ------------------------------------------------------------------ */

type LoadedPage = {
  readonly key: string;
  readonly listings: readonly Listing[];
  readonly hasMore: boolean;
};

type FailedRequest = {
  readonly key: string;
  readonly message: string;
};

export function ListingsBrowser() {
  const searchParams = useSearchParams();

  const [filters, setFilters] = useState<BrowseFilters>(() =>
    readFiltersFromQuery(new URLSearchParams(searchParams.toString()))
  );
  // Filters that have settled (debounced) — what the API request is built from.
  const [applied, setApplied] = useState<BrowseFilters>(() =>
    readFiltersFromQuery(new URLSearchParams(searchParams.toString()))
  );
  const [page, setPage] = useState(0);
  const [retryToken, setRetryToken] = useState(0);
  // Data and failures are keyed by request so stale responses can never
  // overwrite the state of a newer request, and "loading" is derived from
  // a key mismatch instead of being set imperatively.
  const [loaded, setLoaded] = useState<LoadedPage | null>(null);
  const [failed, setFailed] = useState<FailedRequest | null>(null);

  const requestKey = `${filtersToQuery(applied)}|${page}|${retryToken}`;
  const priceError = priceRangeError(applied);
  const isPriceError = priceError !== null;
  const hasFailed = failed !== null && failed.key === requestKey;
  const isLoading = !isPriceError && !hasFailed && (loaded === null || loaded.key !== requestKey);
  const isReady = !isPriceError && !hasFailed && loaded?.key === requestKey;
  const result = loaded !== null && loaded.key === requestKey ? loaded : null;

  const filterCount = activeFilterCount(filters);

  // Debounce every filter change so typing in search or price fields doesn't
  // fire a request per keystroke. Page always restarts at 0 for new filters.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      // Keep the previous reference when nothing actually changed so an
      // identical filter value never triggers a redundant refetch.
      setApplied((previous) =>
        filtersToQuery(previous) === filtersToQuery(filters) ? previous : filters
      );
      setPage(0);
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [filters]);

  // Fetch whenever the applied filters, page, or retry change. State updates
  // happen only in the async callbacks below, never synchronously here.
  useEffect(() => {
    if (priceError) return;

    const controller = new AbortController();

    fetchListings(
      filtersToParams(applied, { limit: PAGE_SIZE, skip: page * PAGE_SIZE }),
      controller.signal
    )
      .then((data) => {
        setLoaded({ key: requestKey, listings: data.listings, hasMore: data.hasMore });
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setFailed({
          key: requestKey,
          message:
            reason instanceof ApiError
              ? reason.message
              : "Something went wrong while loading listings.",
        });
      });

    return () => controller.abort();
  }, [applied, page, priceError, requestKey]);

  // Keep the URL in sync so filtered views are shareable and bookmarkable.
  useEffect(() => {
    const query = filtersToQuery(applied);
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }, [applied]);

  const updateFilter = <K extends keyof BrowseFilters>(key: K, value: BrowseFilters[K]) => {
    setFilters((previous) => ({ ...previous, [key]: value }));
  };

  const clearFilters = () => {
    setFilters(EMPTY_FILTERS);
    setApplied(EMPTY_FILTERS);
    setPage(0);
  };

  const errorMessage = priceError ?? (hasFailed ? failed?.message ?? null : null);
  const showGrid = isReady && result !== null && result.listings.length > 0;
  const firstIndex = page * PAGE_SIZE;
  const lastIndex = firstIndex + (result?.listings.length ?? 0);

  return (
    <div>
      {/* ---------- Search + filters ---------- */}
      <section
        aria-label="Search and filters"
        className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={filters.search}
            onChange={(event) => updateFilter("search", event.target.value)}
            placeholder="Search by title or description..."
            aria-label="Search listings by title or description"
            className="h-11 w-full rounded-full border border-zinc-200 bg-zinc-50 pl-11 pr-4 text-sm text-zinc-900 transition placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <SelectField
            id="filter-category"
            label="Category"
            value={filters.category}
            options={[{ value: "", label: "All categories" }, ...CATEGORY_OPTIONS]}
            onChange={(value) => updateFilter("category", value as ListingCategory | "")}
          />
          <SelectField
            id="filter-condition"
            label="Condition"
            value={filters.condition}
            options={[{ value: "", label: "Any condition" }, ...CONDITION_OPTIONS]}
            onChange={(value) => updateFilter("condition", value as ListingCondition | "")}
          />
          <SelectField
            id="filter-sort"
            label="Sort by"
            value={filters.sort}
            options={SORT_OPTIONS}
            onChange={(value) => updateFilter("sort", value as ListingSort)}
          />
          <TextField
            id="filter-location"
            label="Location"
            value={filters.location}
            placeholder="e.g. Austin"
            onChange={(value) => updateFilter("location", value)}
          />
          <TextField
            id="filter-min-price"
            label="Min price ($)"
            value={filters.minPrice}
            placeholder="0"
            inputMode="decimal"
            onChange={(value) => updateFilter("minPrice", value)}
          />
          <TextField
            id="filter-max-price"
            label="Max price ($)"
            value={filters.maxPrice}
            placeholder="Any"
            inputMode="decimal"
            onChange={(value) => updateFilter("maxPrice", value)}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4">
          <p className="text-xs text-zinc-500" aria-live="polite">
            {priceError ??
              (filterCount === 0
                ? "No filters applied"
                : `${filterCount} filter${filterCount === 1 ? "" : "s"} applied`)}
          </p>
          <button
            type="button"
            onClick={clearFilters}
            disabled={filterCount === 0}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <XIcon className="h-3.5 w-3.5" />
            Clear all
          </button>
        </div>
      </section>

      {/* ---------- Results header ---------- */}
      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm text-zinc-500" aria-live="polite">
          {isReady && result
            ? `${result.listings.length} listing${result.listings.length === 1 ? "" : "s"} on this page`
            : isLoading
              ? "Loading listings…"
              : "\u00a0"}
        </p>
        {showGrid && (
          <p className="text-sm text-zinc-500">
            Showing {firstIndex + 1}–{lastIndex} results
          </p>
        )}
      </div>

      {/* ---------- States ---------- */}
      {errorMessage !== null && (
        <ErrorState
          message={errorMessage}
          canRetry={!isPriceError}
          onRetry={() => setRetryToken((token) => token + 1)}
          onClearFilters={hasActiveFilters(applied) ? clearFilters : null}
        />
      )}

      {isLoading && loaded === null && (
        <div className="mt-6">
          <ListingsSkeleton />
        </div>
      )}

      {showGrid && result !== null && (
        <div
          aria-busy={isLoading}
          className={`mt-6 grid grid-cols-1 gap-5 transition-opacity sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${
            isLoading ? "pointer-events-none opacity-60" : "opacity-100"
          }`}
        >
          {result.listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}

      {isReady && result !== null && result.listings.length === 0 && (
        <EmptyState onClearFilters={clearFilters} canClearFilters={hasActiveFilters(applied)} />
      )}

      {/* ---------- Pagination ---------- */}
      {showGrid && result !== null && (result.hasMore || page > 0) && (
        <nav aria-label="Pagination" className="mt-8 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(0, current - 1))}
            disabled={page === 0 || isLoading}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeftIcon className="h-4 w-4" />
            Previous
          </button>
          <span className="text-sm font-medium text-zinc-600">Page {page + 1}</span>
          <button
            type="button"
            onClick={() => setPage((current) => current + 1)}
            disabled={!result.hasMore || isLoading}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
            <ChevronRightIcon className="h-4 w-4" />
          </button>
        </nav>
      )}
    </div>
  );
}
