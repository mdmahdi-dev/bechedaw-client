import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields, jwtClient } from "better-auth/client/plugins";

/**
 * Better Auth client for the Bechedaw frontend.
 *
 * All auth requests are sent to the Express backend that hosts the
 * Better Auth handler. `NEXT_PUBLIC_API_URL` is inlined at build time
 * by Next.js and must be defined (e.g. in `.env.local`), otherwise the
 * client falls back to the current origin with the `/api/auth` base path.
 *
 * The client and server are separate repositories, so additional user
 * fields are declared manually here with inferAdditionalFields instead
 * of being inferred from the server plugin set. Keep this schema in
 * sync with the server-side user additionalFields configuration.
 */
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  fetchOptions: {
    credentials: "include",
  },
  plugins: [
    jwtClient(),
    inferAdditionalFields({
      user: {
        role: {
          type: ["buyer", "seller", "admin"],
          required: false,
          input: false,
        },
      },
    }),
  ],
});
