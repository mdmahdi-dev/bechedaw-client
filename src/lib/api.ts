/**
 * Client for the Bechedaw API.
 *
 * Covers the public browse endpoints (`GET /api/listings*`) and the
 * authenticated seller workflow (me, seller applications, listing CRUD).
 * Every request sends `credentials: "include"` so the better-auth session
 * cookie travels cross-origin (localhost:3000 → localhost:5000).
 *
 * The browse endpoint reports no total count — pagination is done with
 * `skip`/`limit` and "has more" is detected by requesting one extra row.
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

/** Moderation lifecycle of a listing (mirrors LISTING_STATUSES). */
export type ListingStatus = "pending" | "approved" | "rejected";

/** Account roles (mirrors better-auth's `role` additional field). */
export type UserRole = "buyer" | "seller" | "admin";

/** As returned by `GET /api/users/me`. */
export type MeUser = {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly image: string | null;
  readonly emailVerified: boolean;
  readonly role: UserRole | null;
  readonly createdAt: string;
  readonly updatedAt: string;
};

/**
 * Listing as the API represents it. The public browse only ever returns
 * `status: "approved"` with a stripped review trail; the owner's own
 * listings (`/api/listings/mine`) include every status and the trail.
 */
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
  readonly status: ListingStatus;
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

/* ------------------------------------------------------------------ *
 * Seller applications
 * ------------------------------------------------------------------ */

export type SellerApplicationStatus = "pending" | "approved" | "rejected";

/** As returned by the seller-application endpoints (newest first for /mine). */
export type SellerApplication = {
  readonly id: string;
  readonly userId: string;
  readonly applicantName: string;
  readonly applicantEmail: string;
  readonly storeName: string;
  readonly businessDescription: string;
  readonly contactEmail: string | null;
  readonly phone: string | null;
  readonly reason: string | null;
  readonly status: SellerApplicationStatus;
  readonly reviewedBy: string | null;
  readonly reviewedAt: string | null;
  readonly reviewNote: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
};

/** Body accepted by `POST /api/seller-applications` (only these keys are read). */
export type CreateSellerApplicationInput = {
  readonly storeName: string;
  readonly businessDescription: string;
  readonly contactEmail?: string;
  readonly phone?: string;
  readonly reason?: string;
};

/** Body accepted by `POST /api/listings` — no status/sellerId keys are read. */
export type CreateListingInput = {
  readonly title: string;
  readonly description: string;
  readonly category: ListingCategory;
  readonly price: number;
  readonly condition: ListingCondition;
  readonly location: string;
  readonly images: readonly string[];
};

/** Partial body accepted by `PATCH /api/listings/:id`. */
export type UpdateListingInput = Partial<CreateListingInput>;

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

type RequestOptions = {
  readonly method?: string;
  readonly body?: unknown;
  readonly signal?: AbortSignal;
};

/** Performs a request and parses the JSON body, translating failures into ApiError. */
async function requestJson(url: string, options: RequestOptions = {}): Promise<unknown> {
  const { method = "GET", body, signal } = options;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
      credentials: "include",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "Unable to reach the server. Check your connection and try again.");
  }

  if (!response.ok) {
    let message = `The server responded with status ${response.status}.`;
    try {
      const parsed: unknown = await response.json();
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        "message" in parsed &&
        typeof parsed.message === "string"
      ) {
        message = parsed.message;
      }
    } catch {
      // Non-JSON error body — keep the status-based message.
    }
    throw new ApiError(response.status, message);
  }

  return response.json();
}

/** Asserts `{ success: true }` and returns the parsed body. */
function expectSuccess(body: unknown): Record<string, unknown> {
  if (
    typeof body !== "object" ||
    body === null ||
    (body as { success?: unknown }).success !== true
  ) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }
  return body as Record<string, unknown>;
}

/* ------------------------------------------------------------------ *
 * Public browse
 * ------------------------------------------------------------------ */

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
  // The API caps `limit` at 100, so a page of 100 can't probe further —
  // it is treated as "everything we show".
  const probeLimit = Math.min(params.limit + 1, 100);
  const url = `${API_BASE}/api/listings?${buildQuery({ ...params, limit: probeLimit }).toString()}`;
  const body = expectSuccess(await requestJson(url, { signal }));

  if (!Array.isArray(body.listings)) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  const listings = body.listings as Listing[];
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
  const body = expectSuccess(await requestJson(url, { signal }));

  if (typeof body.listing !== "object" || body.listing === null) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  return body.listing as Listing;
}

/* ------------------------------------------------------------------ *
 * Current user
 * ------------------------------------------------------------------ */

/** `GET /api/users/me` — 401 when the session cookie is missing/expired. */
export async function fetchMe(signal?: AbortSignal): Promise<MeUser> {
  const body = expectSuccess(await requestJson(`${API_BASE}/api/users/me`, { signal }));

  if (typeof body.user !== "object" || body.user === null) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  return body.user as MeUser;
}

/* ------------------------------------------------------------------ *
 * Seller applications
 * ------------------------------------------------------------------ */

/** `POST /api/seller-applications` — 409 when a pending application exists. */
export async function createSellerApplication(
  input: CreateSellerApplicationInput
): Promise<SellerApplication> {
  const body = expectSuccess(
    await requestJson(`${API_BASE}/api/seller-applications`, {
      method: "POST",
      body: input,
    })
  );

  if (typeof body.application !== "object" || body.application === null) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  return body.application as SellerApplication;
}

/** `GET /api/seller-applications/mine` — own applications, newest first. */
export async function fetchMySellerApplications(
  signal?: AbortSignal
): Promise<SellerApplication[]> {
  const body = expectSuccess(
    await requestJson(`${API_BASE}/api/seller-applications/mine`, { signal })
  );

  if (!Array.isArray(body.applications)) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  return body.applications as SellerApplication[];
}

/* ------------------------------------------------------------------ *
 * Seller listing management
 * ------------------------------------------------------------------ */

/** `POST /api/listings` — seller role required; the listing starts `pending`. */
export async function createListing(input: CreateListingInput): Promise<Listing> {
  const body = expectSuccess(
    await requestJson(`${API_BASE}/api/listings`, { method: "POST", body: input })
  );

  if (typeof body.listing !== "object" || body.listing === null) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  return body.listing as Listing;
}

export type MyListingsQuery = {
  /** Empty string (or omitted) returns every status. */
  readonly status?: ListingStatus | "";
  /** Rows per page; one extra row is probed internally to detect a next page. */
  readonly limit: number;
  readonly skip: number;
};

/**
 * `GET /api/listings/mine` — the seller's own listings, newest first,
 * review trail included. Same `limit + 1` has-more probing as the browse.
 */
export async function fetchMyListings(
  query: MyListingsQuery,
  signal?: AbortSignal
): Promise<BrowseResult> {
  const params = new URLSearchParams();
  if (query.status) params.set("status", query.status);
  // The API caps `limit` at 100 — a 100-row page can't probe further.
  params.set("limit", String(Math.min(query.limit + 1, 100)));
  params.set("skip", String(query.skip));

  const body = expectSuccess(
    await requestJson(`${API_BASE}/api/listings/mine?${params.toString()}`, { signal })
  );

  if (!Array.isArray(body.listings)) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  const listings = body.listings as Listing[];
  const hasMore = listings.length > query.limit;

  return {
    listings: hasMore ? listings.slice(0, query.limit) : listings,
    hasMore,
  };
}

/**
 * `PATCH /api/listings/:id` — ownership is enforced server-side (404 for
 * non-owners). Every edit resets the listing to `pending` for re-moderation.
 */
export async function updateListing(id: string, patch: UpdateListingInput): Promise<Listing> {
  const body = expectSuccess(
    await requestJson(`${API_BASE}/api/listings/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: patch,
    })
  );

  if (typeof body.listing !== "object" || body.listing === null) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  return body.listing as Listing;
}

/** `DELETE /api/listings/:id` — ownership is enforced server-side (404). */
export async function deleteListing(id: string): Promise<void> {
  await requestJson(`${API_BASE}/api/listings/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
