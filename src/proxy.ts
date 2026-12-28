import { NextResponse, type NextRequest } from "next/server";

/**
 * Mongo ObjectId shape — mirrors the API's own validation, so a malformed
 * `/listings/<id>` is rejected before any rendering starts.
 */
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

/**
 * With Cache Components, the prerendered shell starts every response with
 * a `200`, so a request-time `notFound()` can only render a streamed
 * "soft 404" (200 + noindex). Checking the id shape here — before the
 * response begins — lets malformed listing URLs return a real `404`.
 *
 * Valid-but-missing ids still need a database lookup, which stays in the
 * page (`notFound()` + noindex); Proxy is deliberately kept fast.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const prefix = "/listings/";
  if (!pathname.startsWith(prefix)) return;

  const id = pathname.slice(prefix.length);
  if (id !== "" && !id.includes("/") && !OBJECT_ID_PATTERN.test(id)) {
    return NextResponse.rewrite(new URL("/_not-found", request.url));
  }
}

export const config = {
  matcher: "/listings/:id",
};
