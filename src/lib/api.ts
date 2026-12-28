/**
 * Minimal client for the public Bechedaw browse endpoints.
 *
 * The backend (`bechedaw-server`) exposes `GET /api/listings` with optional
 * query filters and no total count — pagination is done with `skip`/`limit`
 * and "has more" is detected by requesting one extra row.
 */

/** The ten product categories a listing may declare (mirrors LISTING_CATEGORIES). */
export type ListingCategory =
  | "electronics"
  | "fashion"
  | "home"
  | "beauty"
  | "sports"
  | "books"
  | "toys"
  | "grocery"
  | "automotive"
  | "other";

/** Seller-declared item condition, best to worst (mirrors LISTING_CONDITIONS). */
export type ListingCondition = "new" | "like_new" | "good" | "fair" | "poor";

/** Supported sort orders (mirrors LISTING_SORTS). */
export type ListingSort = "newest" | "oldest" | "price_asc" | "price_desc";

/** Public API representation of an approved listing. */
export type Listing = {
  readonly id: string;
  readonly sellerId: string;
  readonly title: string;
  readonly description: string;
  readonly category: ListingCategory;
  /** Plain dollars, rounded to 2dp by the API. */
  readonly price: number;
  readonly condition: ListingCondition;
  readonly location: string;
  /** Absolute http(s) image URLs; may be empty. */
  readonly images: readonly string[];
  readonly status: "approved";
  readonly reviewedBy: string | null;
  readonly reviewedAt: string | null;
  readonly reviewNote: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
};

/** Validated query accepted by `GET /api/listings`. */
export type BrowseParams = {
  /** Each whitespace-separated term must match the title or description. */
  readonly search?: string;
  readonly category?: ListingCategory | "";
  readonly condition?: ListingCondition | "";
  readonly minPrice?: number;
  readonly maxPrice?: number;
  /** Case-insensitive substring match. */
  readonly location?: string;
  readonly sort?: ListingSort;
  /** Rows per page (1–100); one extra row is probed internally to detect a next page. */
  readonly limit: number;
  readonly skip: number;
};

export type BrowseResult = {
  readonly listings: readonly Listing[];
  /** Whether another page exists after this one. */
  readonly hasMore: boolean;
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

/** Non-2xx response, carrying the API's own `message` when it provides one. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** Builds the query string for a browse request, skipping empty values. */
function buildQuery(params: BrowseParams): URLSearchParams {
  const query = new URLSearchParams();

  if (params.search) query.set("search", params.search);
  if (params.category) query.set("category", params.category);
  if (params.condition) query.set("condition", params.condition);
  if (params.minPrice !== undefined) query.set("minPrice", String(params.minPrice));
  if (params.maxPrice !== undefined) query.set("maxPrice", String(params.maxPrice));
  if (params.location) query.set("location", params.location);
  query.set("sort", params.sort ?? "newest");
  query.set("limit", String(params.limit));
  query.set("skip", String(params.skip));

  return query;
}

/** Performs a GET and parses the JSON body, translating failures into ApiError. */
async function requestJson(url: string, signal?: AbortSignal): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, {
      signal,
      headers: { Accept: "application/json" },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "Unable to reach the server. Check your connection and try again.");
  }

  if (!response.ok) {
    let message = `The server responded with status ${response.status}.`;
    try {
      const body: unknown = await response.json();
      if (
        typeof body === "object" &&
        body !== null &&
        "message" in body &&
        typeof body.message === "string"
      ) {
        message = body.message;
      }
    } catch {
      // Non-JSON error body — keep the status-based message.
    }
    throw new ApiError(response.status, message);
  }

  return response.json();
}

/**
 * Fetches one page of approved listings.
 *
 * `limit` is the desired page size — one extra row is requested from the
 * API internally, because the endpoint reports no total count and the
 * extra row is the only "has more" signal. The returned array never
 * exceeds `limit` rows.
 */
export async function fetchListings(
  params: BrowseParams,
  signal?: AbortSignal
): Promise<BrowseResult> {
  const url = `${API_BASE}/api/listings?${buildQuery({ ...params, limit: params.limit + 1 }).toString()}`;
  const body = await requestJson(url, signal);

  if (
    typeof body !== "object" ||
    body === null ||
    !Array.isArray((body as { listings?: unknown }).listings)
  ) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  const listings = (body as { listings: Listing[] }).listings;
  const hasMore = listings.length > params.limit;

  return {
    listings: hasMore ? listings.slice(0, params.limit) : listings,
    hasMore,
  };
}

/**
 * Fetches a single approved listing by id.
 *
 * The API answers 400 for a malformed id and 404 for anything that is
 * missing or not approved — both surface as ApiError so callers can map
 * them to a not-found state.
 */
export async function fetchListing(id: string, signal?: AbortSignal): Promise<Listing> {
  const url = `${API_BASE}/api/listings/${encodeURIComponent(id)}`;
  const body = await requestJson(url, signal);

  if (
    typeof body !== "object" ||
    body === null ||
    typeof (body as { listing?: unknown }).listing !== "object" ||
    (body as { listing: unknown }).listing === null
  ) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  return (body as { listing: Listing }).listing;
}
