/**
 * Client for the Bechedaw API.
 *
 * Covers the public browse endpoints (`GET /api/listings*`), the
 * authenticated seller workflow (me, seller applications, listing CRUD),
 * the admin moderation surface (queues, approve/reject, statistics), and
 * the public AI assistant (`POST /api/assistant`).
 * Every request sends `credentials: "include"` so the better-auth session
 * cookie travels cross-origin (localhost:3000 → localhost:5000).
 *
 * The browse endpoint reports no total count — pagination is done with
 * `skip`/`limit` and "has more" is detected by requesting one extra row.
 */

import { authClient } from "./auth-client";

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

/* ------------------------------------------------------------------ *
 * In-memory JWT cache (never persisted to localStorage/sessionStorage)
 * ------------------------------------------------------------------ */

/** Refresh cached JWTs this long before their `exp` claim to avoid boundary 401s. */
const TOKEN_EXPIRY_SKEW_MS = 30_000;
/** Conservative fallback TTL if a token has no readable numeric `exp`. */
const FALLBACK_TOKEN_TTL_MS = 60_000;

type CachedJwt = {
  readonly token: string;
  readonly expiresAtMs: number;
};

let cachedJwt: CachedJwt | null = null;
let inflightTokenPromise: Promise<string | null> | null = null;
let tokenGeneration = 0;

/**
 * Clears the in-memory JWT cache and invalidates any in-flight token fetch.
 * Call on sign-out, account switch, or authentication failures.
 */
export function clearAuthTokenCache(): void {
  cachedJwt = null;
  inflightTokenPromise = null;
  tokenGeneration += 1;
}

/**
 * Decodes the JWT `exp` claim strictly for client-side cache TTL scheduling.
 * Authorization is never decided on the client — the backend verifies every
 * token cryptographically against Better Auth's JWKS.
 */
function parseJwtExpiryMs(token: string): number | null {
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) return null;

  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const payload: unknown = JSON.parse(atob(padded));
    if (
      typeof payload === "object" &&
      payload !== null &&
      "exp" in payload &&
      typeof payload.exp === "number" &&
      Number.isFinite(payload.exp)
    ) {
      return payload.exp * 1000;
    }
    return null;
  } catch {
    return null;
  }
}

/** Fetches a fresh JWT via Better Auth's official `token()` endpoint and caches it safely in memory. */
async function getAccessToken(): Promise<string | null> {
  const now = Date.now();
  if (cachedJwt !== null && cachedJwt.expiresAtMs > now + TOKEN_EXPIRY_SKEW_MS) {
    return cachedJwt.token;
  }

  if (inflightTokenPromise !== null) {
    return inflightTokenPromise;
  }

  const requestGeneration = tokenGeneration;

  const promise = (async (): Promise<string | null> => {
    try {
      const result = await authClient.token();
      if (tokenGeneration !== requestGeneration) {
        return null;
      }

      if (result.error || !result.data || typeof result.data.token !== "string") {
        cachedJwt = null;
        return null;
      }

      const token = result.data.token;
      const expiryMs = parseJwtExpiryMs(token) ?? Date.now() + FALLBACK_TOKEN_TTL_MS;

      if (expiryMs > Date.now() + TOKEN_EXPIRY_SKEW_MS) {
        cachedJwt = { token, expiresAtMs: expiryMs };
      } else {
        cachedJwt = null;
      }

      return token;
    } catch {
      if (tokenGeneration === requestGeneration) {
        cachedJwt = null;
      }
      return null;
    } finally {
      if (tokenGeneration === requestGeneration) {
        inflightTokenPromise = null;
      }
    }
  })();

  inflightTokenPromise = promise;
  return promise;
}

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
  /** When true, fetches/attaches the Better Auth Bearer JWT alongside credentials. */
  readonly auth?: boolean;
};

/** Performs a request and parses the JSON body, translating failures into ApiError. */
async function requestJson(url: string, options: RequestOptions = {}): Promise<unknown> {
  const { method = "GET", body, signal, auth = false } = options;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  if (auth) {
    const token = await getAccessToken();
    if (token !== null) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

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
    if (auth && response.status === 401) {
      clearAuthTokenCache();
    }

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

/** `GET /api/users/me` — 401 when the session/JWT is missing/expired. */
export async function fetchMe(signal?: AbortSignal): Promise<MeUser> {
  const body = expectSuccess(await requestJson(`${API_BASE}/api/users/me`, { signal, auth: true }));

  if (typeof body.user !== "object" || body.user === null) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  return body.user as MeUser;
}

/* ------------------------------------------------------------------ *
 * Orders and Stripe checkout
 * ------------------------------------------------------------------ */

/** Every state an order can be in (mirrors the server's ORDER_STATUSES). */
export type OrderStatus =
  | "pending"
  | "paid"
  | "shipped"
  | "delivered"
  | "payment_failed"
  | "cancelled"
  | "refunded";

/**
 * The listing as it looked when the order was placed. Listings stay editable
 * after a sale, so an order always reads back through this snapshot.
 */
export type OrderListingSnapshot = {
  readonly title: string;
  readonly images: readonly string[];
  readonly location: string;
  /** Plain dollars, exactly as the listing priced it. */
  readonly price: number;
};

/** As returned by the order endpoints. */
export type Order = {
  readonly id: string;
  readonly buyerId: string;
  readonly sellerId: string;
  readonly listingId: string;
  readonly listingSnapshot: OrderListingSnapshot;
  /** Plain dollars. */
  readonly amount: number;
  /** The same amount in cents — what Stripe actually charges. */
  readonly amountCents: number;
  readonly currency: string;
  readonly status: OrderStatus;
  readonly stripeSessionId: string | null;
  readonly paidAt: string | null;
  readonly cancelledAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
};

export type SellerSalesOrder = Order & {
  readonly buyer: {
    readonly name: string;
    readonly email: string;
  };
};

export type SellerSalesSummary = {
  readonly totalListings: number;
  readonly totalOrders: number;
  readonly totalRevenueCents: number;
  readonly pendingShipments: number;
};

export type SellerSalesPage = Page<SellerSalesOrder> & {
  readonly summary: SellerSalesSummary;
};

function isNonNegativeSafeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export type MyOrdersQuery = {
  /** Empty string (or omitted) returns every status. */
  readonly status?: OrderStatus | "";
  /** Rows per page; one extra row is probed internally to detect a next page. */
  readonly limit: number;
  readonly skip: number;
};

/**
 * `POST /api/orders` — body is exactly `{ listingId }`; the buyer, the seller
 * and the price are all resolved server-side from the verified session and
 * the approved listing, so nothing in the body can be tampered with.
 */
export async function createOrder(listingId: string): Promise<Order> {
  const body = expectSuccess(
    await requestJson(`${API_BASE}/api/orders`, {
      method: "POST",
      body: { listingId },
      auth: true,
    })
  );

  if (typeof body.order !== "object" || body.order === null) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  return body.order as Order;
}

/**
 * `GET /api/orders/mine` — the caller's own purchases, newest first. The
 * endpoint reports no total count, so one extra row is probed to detect a
 * next page (same convention as the browse and admin queues).
 */
export async function fetchMyOrders(
  query: MyOrdersQuery,
  signal?: AbortSignal
): Promise<Page<Order>> {
  const params = new URLSearchParams();
  if (query.status) params.set("status", query.status);
  // The API caps `limit` at 100 — a 100-row page can't probe further.
  params.set("limit", String(Math.min(query.limit + 1, 100)));
  params.set("skip", String(query.skip));

  return fetchPaged<Order>(
    `${API_BASE}/api/orders/mine?${params.toString()}`,
    "orders",
    query.limit,
    signal
  );
}

/** Seller-owned orders and account summary. Seller identity comes from auth, not this query. */
export async function fetchSellerSales(
  query: { readonly limit: number; readonly skip: number },
  signal?: AbortSignal
): Promise<SellerSalesPage> {
  const params = new URLSearchParams();
  params.set("limit", String(Math.min(query.limit + 1, 100)));
  params.set("skip", String(query.skip));

  const body = expectSuccess(
    await requestJson(`${API_BASE}/api/orders/sales?${params.toString()}`, {
      signal,
      auth: true,
    })
  );

  if (!Array.isArray(body.orders) || typeof body.summary !== "object" || body.summary === null) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  const summary = body.summary as Record<string, unknown>;
  if (
    !isNonNegativeSafeInteger(summary.totalListings) ||
    !isNonNegativeSafeInteger(summary.totalOrders) ||
    !isNonNegativeSafeInteger(summary.totalRevenueCents) ||
    !isNonNegativeSafeInteger(summary.pendingShipments)
  ) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  const orders = body.orders as SellerSalesOrder[];
  const hasMore = orders.length > query.limit;

  return {
    items: hasMore ? orders.slice(0, query.limit) : orders,
    hasMore,
    summary: {
      totalListings: summary.totalListings,
      totalOrders: summary.totalOrders,
      totalRevenueCents: summary.totalRevenueCents,
      pendingShipments: summary.pendingShipments,
    },
  };
}

/** Sellers may only advance fulfillment; payment state is never sent to this endpoint. */
export async function updateSellerOrderStatus(
  orderId: string,
  status: "shipped" | "delivered"
): Promise<Order> {
  const body = expectSuccess(
    await requestJson(`${API_BASE}/api/orders/${encodeURIComponent(orderId)}/status`, {
      method: "PATCH",
      body: { status },
      auth: true,
    })
  );

  if (typeof body.order !== "object" || body.order === null) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  return body.order as Order;
}

/**
 * `POST /api/orders/:id/checkout` — creates (or reuses) the Stripe Checkout
 * Session for a *pending* order and hands back the URL to redirect the buyer
 * to. The amount always comes from the saved server-side order.
 */
export async function startCheckout(orderId: string): Promise<{
  readonly checkoutUrl: string;
  readonly sessionId: string;
}> {
  const body = expectSuccess(
    await requestJson(
      `${API_BASE}/api/orders/${encodeURIComponent(orderId)}/checkout`,
      { method: "POST", body: {}, auth: true }
    )
  );

  if (typeof body.checkoutUrl !== "string" || body.checkoutUrl.length === 0) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  return {
    checkoutUrl: body.checkoutUrl,
    sessionId: typeof body.sessionId === "string" ? body.sessionId : "",
  };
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
      auth: true,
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
    await requestJson(`${API_BASE}/api/seller-applications/mine`, { signal, auth: true })
  );

  if (!Array.isArray(body.applications)) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  return body.applications as SellerApplication[];
}

/* ------------------------------------------------------------------ *
 * Admin — seller applications
 * ------------------------------------------------------------------ */

/** One page of rows plus whether another page exists after it. */
export type Page<T> = {
  readonly items: readonly T[];
  readonly hasMore: boolean;
};

/**
 * Reads one page out of an admin list response. The caller has already
 * probed `limit + 1` rows in the URL — the API reports no total count, so
 * the extra row is the only "has more" signal.
 */
async function fetchPaged<T>(
  url: string,
  arrayKey: "listings" | "applications" | "orders",
  limit: number,
  signal?: AbortSignal
): Promise<Page<T>> {
  const body = expectSuccess(await requestJson(url, { signal, auth: true }));
  const rows = body[arrayKey];

  if (!Array.isArray(rows)) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  const items = rows as T[];
  const hasMore = items.length > limit;

  return { items: hasMore ? items.slice(0, limit) : items, hasMore };
}

export type AdminApplicationsQuery = {
  /** Empty string (or omitted) returns every status. */
  readonly status?: SellerApplicationStatus | "";
  /** Rows per page; one extra row is probed internally to detect a next page. */
  readonly limit: number;
  readonly skip: number;
};

/**
 * `GET /api/seller-applications` — the admin review queue, newest first.
 * The server answers 401 without a session and 403 for non-admins.
 */
export async function fetchAdminSellerApplications(
  query: AdminApplicationsQuery,
  signal?: AbortSignal
): Promise<Page<SellerApplication>> {
  const params = new URLSearchParams();
  if (query.status) params.set("status", query.status);
  // The API caps `limit` at 100 — a 100-row page can't probe further.
  params.set("limit", String(Math.min(query.limit + 1, 100)));
  params.set("skip", String(query.skip));

  return fetchPaged<SellerApplication>(
    `${API_BASE}/api/seller-applications?${params.toString()}`,
    "applications",
    query.limit,
    signal
  );
}

/**
 * `POST /api/seller-applications/:id/approve` — atomically `pending →
 * approved` and promotes the applicant to the seller role. A second attempt
 * answers 409.
 */
export async function approveSellerApplication(
  id: string,
  reviewNote?: string
): Promise<SellerApplication> {
  const body = expectSuccess(
    await requestJson(`${API_BASE}/api/seller-applications/${encodeURIComponent(id)}/approve`, {
      method: "POST",
      body: { reviewNote: reviewNote ?? null },
      auth: true,
    })
  );

  if (typeof body.application !== "object" || body.application === null) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  return body.application as SellerApplication;
}

/**
 * `POST /api/seller-applications/:id/reject` — atomically `pending →
 * rejected`. The note is stored on the review trail and shown to the
 * applicant; a second attempt answers 409.
 */
export async function rejectSellerApplication(
  id: string,
  reviewNote?: string
): Promise<SellerApplication> {
  const body = expectSuccess(
    await requestJson(`${API_BASE}/api/seller-applications/${encodeURIComponent(id)}/reject`, {
      method: "POST",
      body: { reviewNote: reviewNote ?? null },
      auth: true,
    })
  );

  if (typeof body.application !== "object" || body.application === null) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  return body.application as SellerApplication;
}

/* ------------------------------------------------------------------ *
 * Seller listing management
 * ------------------------------------------------------------------ */

/** `POST /api/listings` — seller role required; the listing starts `pending`. */
export async function createListing(input: CreateListingInput): Promise<Listing> {
  const body = expectSuccess(
    await requestJson(`${API_BASE}/api/listings`, { method: "POST", body: input, auth: true })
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
    await requestJson(`${API_BASE}/api/listings/mine?${params.toString()}`, { signal, auth: true })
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
      auth: true,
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
    auth: true,
  });
}

/* ------------------------------------------------------------------ *
 * Admin — listing moderation
 * ------------------------------------------------------------------ */

export type AdminListingsQuery = {
  /** Empty string (or omitted) defaults to the moderation queue (`pending`). */
  readonly status?: ListingStatus | "";
  /** Rows per page; one extra row is probed internally to detect a next page. */
  readonly limit: number;
  readonly skip: number;
};

/**
 * `GET /api/listings/admin` — the moderation queue (or any status filter),
 * newest first, review trail included. The server answers 401 without a
 * session and 403 for non-admins.
 */
export async function fetchAdminListings(
  query: AdminListingsQuery,
  signal?: AbortSignal
): Promise<Page<Listing>> {
  const params = new URLSearchParams();
  if (query.status) params.set("status", query.status);
  // The API caps `limit` at 100 — a 100-row page can't probe further.
  params.set("limit", String(Math.min(query.limit + 1, 100)));
  params.set("skip", String(query.skip));

  return fetchPaged<Listing>(
    `${API_BASE}/api/listings/admin?${params.toString()}`,
    "listings",
    query.limit,
    signal
  );
}

export type ReviewListingInput = {
  /** Optional note stored on the listing's review trail (max 1000 chars). */
  readonly reviewNote?: string;
  /**
   * The `updatedAt` the admin actually reviewed. When set, the API answers
   * 409 if the listing changed since — content edited after review can
   * never be approved silently.
   */
  readonly expectedUpdatedAt?: string;
};

/** Request body for the listing review endpoints. */
function reviewBody(input: ReviewListingInput): Record<string, string | null> {
  return {
    reviewNote: input.reviewNote ?? null,
    ...(input.expectedUpdatedAt ? { expectedUpdatedAt: input.expectedUpdatedAt } : {}),
  };
}

/**
 * `POST /api/listings/admin/:id/approve` — atomically `pending → approved`,
 * recording who reviewed it and when.
 */
export async function approveAdminListing(
  id: string,
  input: ReviewListingInput = {}
): Promise<Listing> {
  const body = expectSuccess(
    await requestJson(`${API_BASE}/api/listings/admin/${encodeURIComponent(id)}/approve`, {
      method: "POST",
      body: reviewBody(input),
      auth: true,
    })
  );

  if (typeof body.listing !== "object" || body.listing === null) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  return body.listing as Listing;
}

/**
 * `POST /api/listings/admin/:id/reject` — atomically `pending → rejected`.
 * The note is stored on the review trail and shown to the seller.
 */
export async function rejectAdminListing(
  id: string,
  input: ReviewListingInput = {}
): Promise<Listing> {
  const body = expectSuccess(
    await requestJson(`${API_BASE}/api/listings/admin/${encodeURIComponent(id)}/reject`, {
      method: "POST",
      body: reviewBody(input),
      auth: true,
    })
  );

  if (typeof body.listing !== "object" || body.listing === null) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  return body.listing as Listing;
}

/* ------------------------------------------------------------------ *
 * Admin — dashboard statistics
 * ------------------------------------------------------------------ */

/** Both moderation statuses, in lifecycle order. */
const MODERATION_STATUSES = ["pending", "approved", "rejected"] as const;

/** The three account roles. */
const ACCOUNT_ROLES = ["buyer", "seller", "admin"] as const;

export type AdminStats = {
  /** Seller applications per moderation status. */
  readonly applications: Record<SellerApplicationStatus, number>;
  /** Listings per moderation status. */
  readonly listings: Record<ListingStatus, number>;
  /** Accounts per role (`role` missing on a document counts as `buyer`). */
  readonly users: Record<UserRole, number>;
};

/** Validates one `{ status: count }` object; anything else is a 500. */
function asCountRecord<T extends string>(value: unknown, keys: readonly T[]): Record<T, number> {
  if (typeof value !== "object" || value === null) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  const source = value as Record<string, unknown>;
  const counts = {} as Record<T, number>;

  for (const key of keys) {
    const count = source[key];
    if (typeof count !== "number" || !Number.isFinite(count)) {
      throw new ApiError(500, "The server returned an unexpected response.");
    }
    counts[key] = count;
  }

  return counts;
}

/**
 * `GET /api/admin/stats` — aggregated counters for the dashboard overview:
 * both queues by status and accounts by role. Admin-only; the counts come
 * from MongoDB aggregations, so the payload stays small.
 */
export async function fetchAdminStats(signal?: AbortSignal): Promise<AdminStats> {
  const body = expectSuccess(
    await requestJson(`${API_BASE}/api/admin/stats`, { signal, auth: true })
  );

  if (typeof body.stats !== "object" || body.stats === null) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  const stats = body.stats as { applications?: unknown; listings?: unknown; users?: unknown };

  return {
    applications: asCountRecord(stats.applications, MODERATION_STATUSES),
    listings: asCountRecord(stats.listings, MODERATION_STATUSES),
    users: asCountRecord(stats.users, ACCOUNT_ROLES),
  };
}

/* ------------------------------------------------------------------ *
 * AI assistant
 * ------------------------------------------------------------------ */

/** Longest message the assistant accepts — mirrors the backend's cap. */
export const MAX_ASSISTANT_MESSAGE_LENGTH = 1000;

/**
 * The subset of an approved listing the assistant may return (the server's
 * `GroundedListing`): no images, seller, status or review trail, because
 * the assistant only answers text questions.
 */
export type AssistantListing = {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly category: ListingCategory;
  readonly price: number;
  readonly condition: ListingCondition;
  readonly location: string;
};

/** Successful `POST /api/assistant` payload. */
export type AssistantResult = {
  readonly reply: string;
  readonly listings: readonly AssistantListing[];
};

/** User-facing description of a failed assistant request. */
export type AssistantFailure = {
  readonly message: string;
  /** Whether re-sending the same message could plausibly succeed. */
  readonly retryable: boolean;
};

/**
 * Used only when an error response arrived without a JSON body (a proxy
 * error page, for example) — the API's own `message` is always preferred.
 */
const ASSISTANT_FALLBACK_MESSAGES: Readonly<Record<number, string>> = {
  400: "Your message could not be sent. Please rephrase it and try again.",
  413: "Your message is too long. Please shorten it and try again.",
  429: "You are sending messages too quickly. Please wait a moment and try again.",
  500: "Something went wrong on the server. Please try again.",
  502: "The assistant is temporarily unavailable. Please try again later.",
  503: "The AI assistant is not configured on this server.",
  504: "The assistant took too long to respond. Please try again.",
};

/** Prefix `requestJson` uses when an error body could not be parsed. */
const GENERIC_STATUS_PREFIX = "The server responded with status ";

/**
 * `POST /api/assistant` — asks the Gemini-backed assistant, which answers
 * strictly from approved listings. Public by design (no session cookie) and
 * rate limited server-side, so a 429 is an expected, retryable outcome.
 */
export async function askAssistant(
  message: string,
  signal?: AbortSignal
): Promise<AssistantResult> {
  const body = expectSuccess(
    await requestJson(`${API_BASE}/api/assistant`, {
      method: "POST",
      body: { message },
      signal,
    })
  );

  const rawListings: unknown = body.listings;
  if (typeof body.reply !== "string" || !Array.isArray(rawListings)) {
    throw new ApiError(500, "The server returned an unexpected response.");
  }

  // The reply is the point of the request: a malformed row is dropped
  // rather than failing the whole answer.
  const listings = (rawListings as unknown[]).filter(isAssistantListing);

  return { reply: body.reply, listings };
}

/** Type guard for one listing row inside an assistant payload. */
function isAssistantListing(value: unknown): value is AssistantListing {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.title === "string" &&
    typeof record.description === "string" &&
    typeof record.category === "string" &&
    typeof record.price === "number" &&
    typeof record.condition === "string" &&
    typeof record.location === "string"
  );
}

/**
 * Turns any `askAssistant` rejection into copy the chat can show, plus
 * whether retrying makes sense. Network failures (status 0), 429 and 5xx
 * are retryable; client errors (400/413) are not — the message itself
 * has to change first.
 */
export function describeAssistantFailure(reason: unknown): AssistantFailure {
  if (!(reason instanceof ApiError)) {
    return { message: "Something went wrong. Please try again.", retryable: true };
  }

  const message = reason.message.startsWith(GENERIC_STATUS_PREFIX)
    ? (ASSISTANT_FALLBACK_MESSAGES[reason.status] ??
      "Something went wrong. Please try again.")
    : reason.message;

  return {
    message,
    retryable: reason.status === 0 || reason.status === 429 || reason.status >= 500,
  };
}
