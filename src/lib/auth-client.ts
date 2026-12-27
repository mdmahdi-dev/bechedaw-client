import { createAuthClient } from "better-auth/react";

/**
 * Better Auth client for the Bechedaw frontend.
 *
 * All auth requests are sent to the Express backend that hosts the
 * Better Auth handler. `NEXT_PUBLIC_API_URL` is inlined at build time
 * by Next.js and must be defined (e.g. in `.env.local`), otherwise the
 * client falls back to the current origin with the `/api/auth` base path.
 */
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  fetchOptions: {
    credentials: "include",
  },
});
