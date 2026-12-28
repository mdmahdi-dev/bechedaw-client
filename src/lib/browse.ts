/**
 * Browse-page helpers: filter option lists, display labels, category visuals,
 * relative timestamps, and serialisation of filter state to/from the URL.
 */

import type { ComponentType } from "react";
import type {
  BrowseParams,
  ListingCategory,
  ListingCondition,
  ListingSort,
} from "./api";
import {
  BagIcon,
  BookIcon,
  CarIcon,
  DumbbellIcon,
  GamepadIcon,
  HomeIcon,
  SmartphoneIcon,
  ShirtIcon,
  SparklesIcon,
  StarIcon,
  type IconProps,
} from "@/components/icons";

/* ------------------------------------------------------------------ *
 * Option lists (must stay in sync with the backend's listing types)
 * ------------------------------------------------------------------ */

export type FilterOption<T extends string> = {
  readonly value: T;
  readonly label: string;
};

export const CATEGORY_OPTIONS: readonly FilterOption<ListingCategory>[] = [
  { value: "electronics", label: "Electronics" },
  { value: "fashion", label: "Fashion" },
  { value: "home", label: "Home & Garden" },
  { value: "beauty", label: "Beauty" },
  { value: "sports", label: "Sports & Outdoors" },
  { value: "books", label: "Books" },
  { value: "toys", label: "Toys & Games" },
  { value: "grocery", label: "Grocery" },
  { value: "automotive", label: "Automotive" },
  { value: "other", label: "Other" },
];

export const CONDITION_OPTIONS: readonly FilterOption<ListingCondition>[] = [
  { value: "new", label: "New" },
  { value: "like_new", label: "Like new" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
  { value: "poor", label: "Poor" },
];

export const SORT_OPTIONS: readonly FilterOption<ListingSort>[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];

/** Display label for a raw API category value. */
export function categoryLabel(category: ListingCategory): string {
  return CATEGORY_OPTIONS.find((option) => option.value === category)?.label ?? category;
}

/** Display label for a raw API condition value. */
export function conditionLabel(condition: ListingCondition): string {
  return CONDITION_OPTIONS.find((option) => option.value === condition)?.label ?? condition;
}

/* ------------------------------------------------------------------ *
 * Category visuals — icon + placeholder gradient when a listing has
 * no photo (same temporary-gradient approach as the homepage card).
 * ------------------------------------------------------------------ */

type CategoryVisual = {
  readonly icon: ComponentType<IconProps>;
  readonly gradient: string;
};

export const categoryVisuals: Record<ListingCategory, CategoryVisual> = {
  electronics: { icon: SmartphoneIcon, gradient: "from-sky-100 via-cyan-50 to-emerald-50" },
  fashion: { icon: ShirtIcon, gradient: "from-fuchsia-100 via-pink-50 to-rose-50" },
  home: { icon: HomeIcon, gradient: "from-emerald-100 via-teal-50 to-cyan-50" },
  beauty: { icon: StarIcon, gradient: "from-rose-100 via-pink-50 to-purple-50" },
  sports: { icon: DumbbellIcon, gradient: "from-lime-100 via-green-50 to-emerald-50" },
  books: { icon: BookIcon, gradient: "from-violet-100 via-purple-50 to-indigo-50" },
  toys: { icon: GamepadIcon, gradient: "from-indigo-100 via-blue-50 to-cyan-50" },
  grocery: { icon: BagIcon, gradient: "from-amber-100 via-lime-50 to-emerald-50" },
  automotive: { icon: CarIcon, gradient: "from-slate-100 via-zinc-50 to-zinc-200" },
  other: { icon: SparklesIcon, gradient: "from-zinc-100 via-zinc-50 to-zinc-200" },
};

/* ------------------------------------------------------------------ *
 * Formatting
 * ------------------------------------------------------------------ */

const priceFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** "$479" — whole dollars, matching the homepage cards. */
export function formatPrice(price: number): string {
  return priceFormatter.format(price);
}

/**
 * "Dec 28, 2026" — formatted in UTC so server render and hydration always
 * agree regardless of the client's timezone.
 */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const WEEK_MS = 7 * DAY_MS;
const MONTH_MS = 30 * DAY_MS;
const YEAR_MS = 365 * DAY_MS;

/** "2 hours ago" / "3 days ago" from an ISO timestamp. */
export function formatRelativeTime(iso: string): string {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return "";

  const elapsed = Date.now() - then;
  if (elapsed < 0) return "Just now";

  const plural = (value: number, unit: string) =>
    `${value} ${unit}${value === 1 ? "" : "s"} ago`;

  if (elapsed < MINUTE_MS) return "Just now";
  if (elapsed < HOUR_MS) return plural(Math.floor(elapsed / MINUTE_MS), "minute");
  if (elapsed < DAY_MS) return plural(Math.floor(elapsed / HOUR_MS), "hour");
  if (elapsed < WEEK_MS) return plural(Math.floor(elapsed / DAY_MS), "day");
  if (elapsed < MONTH_MS) return plural(Math.floor(elapsed / WEEK_MS), "week");
  if (elapsed < YEAR_MS) return plural(Math.floor(elapsed / MONTH_MS), "month");
  return plural(Math.floor(elapsed / YEAR_MS), "year");
}

/* ------------------------------------------------------------------ *
 * Filter state
 * ------------------------------------------------------------------ */

/** Everything the user can control on the browse page. Prices stay strings. */
export type BrowseFilters = {
  readonly search: string;
  readonly category: ListingCategory | "";
  readonly condition: ListingCondition | "";
  readonly minPrice: string;
  readonly maxPrice: string;
  readonly location: string;
  readonly sort: ListingSort;
};

export const EMPTY_FILTERS: BrowseFilters = {
  search: "",
  category: "",
  condition: "",
  minPrice: "",
  maxPrice: "",
  location: "",
  sort: "newest",
};

/** Parses a price input; returns undefined for empty/invalid/non-positive input. */
function parsePrice(value: string): number | undefined {
  const trimmed = value.trim();
  if (trimmed === "") return undefined;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return parsed;
}

/**
 * Client-side guard so we never send `minPrice > maxPrice` (the API answers
 * 400). Returns a user-facing message, or null when the range is valid.
 */
export function priceRangeError(filters: BrowseFilters): string | null {
  const min = parsePrice(filters.minPrice);
  const max = parsePrice(filters.maxPrice);
  if (min !== undefined && max !== undefined && min > max) {
    return "Minimum price can’t be greater than maximum price.";
  }
  return null;
}

/** True when at least one filter (other than the default sort) is active. */
export function hasActiveFilters(filters: BrowseFilters): boolean {
  return (
    filters.search !== "" ||
    filters.category !== "" ||
    filters.condition !== "" ||
    filters.minPrice.trim() !== "" ||
    filters.maxPrice.trim() !== "" ||
    filters.location.trim() !== ""
  );
}

/** Converts filter state into validated API query parameters. */
export function filtersToParams(
  filters: BrowseFilters,
  page: { readonly limit: number; readonly skip: number }
): BrowseParams {
  const params: BrowseParams = {
    sort: filters.sort,
    limit: page.limit,
    skip: page.skip,
  };

  const search = filters.search.trim();
  const location = filters.location.trim();
  const minPrice = parsePrice(filters.minPrice);
  const maxPrice = parsePrice(filters.maxPrice);

  return {
    ...params,
    ...(search !== "" ? { search } : {}),
    ...(filters.category !== "" ? { category: filters.category } : {}),
    ...(filters.condition !== "" ? { condition: filters.condition } : {}),
    ...(minPrice !== undefined ? { minPrice } : {}),
    ...(maxPrice !== undefined ? { maxPrice } : {}),
    ...(location !== "" ? { location } : {}),
  };
}

/* ------------------------------------------------------------------ *
 * URL <-> filter state (keeps browse URLs shareable/bookmarkable)
 * ------------------------------------------------------------------ */

const QUERY_KEYS = {
  search: "q",
  category: "category",
  condition: "condition",
  minPrice: "min_price",
  maxPrice: "max_price",
  location: "location",
  sort: "sort",
} as const;

function isCategory(value: string): value is ListingCategory {
  return CATEGORY_OPTIONS.some((option) => option.value === value);
}

function isCondition(value: string): value is ListingCondition {
  return CONDITION_OPTIONS.some((option) => option.value === value);
}

function isSort(value: string): value is ListingSort {
  return SORT_OPTIONS.some((option) => option.value === value);
}

/** Reads filter state out of the current query string. */
export function readFiltersFromQuery(query: URLSearchParams): BrowseFilters {
  const category = query.get(QUERY_KEYS.category) ?? "";
  const condition = query.get(QUERY_KEYS.condition) ?? "";
  const sort = query.get(QUERY_KEYS.sort) ?? "";

  return {
    search: query.get(QUERY_KEYS.search) ?? "",
    category: isCategory(category) ? category : "",
    condition: isCondition(condition) ? condition : "",
    minPrice: query.get(QUERY_KEYS.minPrice) ?? "",
    maxPrice: query.get(QUERY_KEYS.maxPrice) ?? "",
    location: query.get(QUERY_KEYS.location) ?? "",
    sort: isSort(sort) ? sort : EMPTY_FILTERS.sort,
  };
}

/** Serialises filter state to a query string ("" when nothing is active). */
export function filtersToQuery(filters: BrowseFilters): string {
  const query = new URLSearchParams();

  if (filters.search.trim() !== "") query.set(QUERY_KEYS.search, filters.search.trim());
  if (filters.category !== "") query.set(QUERY_KEYS.category, filters.category);
  if (filters.condition !== "") query.set(QUERY_KEYS.condition, filters.condition);
  if (filters.minPrice.trim() !== "") query.set(QUERY_KEYS.minPrice, filters.minPrice.trim());
  if (filters.maxPrice.trim() !== "") query.set(QUERY_KEYS.maxPrice, filters.maxPrice.trim());
  if (filters.location.trim() !== "") query.set(QUERY_KEYS.location, filters.location.trim());
  if (filters.sort !== EMPTY_FILTERS.sort) query.set(QUERY_KEYS.sort, filters.sort);

  return query.toString();
}

/** Number of listings currently filtered down (search counts as one). */
export function activeFilterCount(filters: BrowseFilters): number {
  let count = 0;
  if (filters.search.trim() !== "") count += 1;
  if (filters.category !== "") count += 1;
  if (filters.condition !== "") count += 1;
  if (filters.minPrice.trim() !== "" || filters.maxPrice.trim() !== "") count += 1;
  if (filters.location.trim() !== "") count += 1;
  return count;
}
