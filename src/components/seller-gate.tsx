"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ApiError, fetchMe, type MeUser } from "@/lib/api";

type GateState =
  | { readonly phase: "loading" }
  | { readonly phase: "error"; readonly message: string }
  | { readonly phase: "unauthorized" }
  | { readonly phase: "ready"; readonly user: MeUser };

const SellerUserContext = createContext<MeUser | null>(null);

/**
 * The authenticated user the gate resolved. Only valid inside a
 * `<SellerGate>` subtree — the value is `null` elsewhere.
 */
export function useSellerUser(): MeUser {
  const user = useContext(SellerUserContext);
  if (!user) {
    throw new Error("useSellerUser must be used inside a <SellerGate>.");
  }
  return user;
}

type SellerGateProps = {
  /** `seller` additionally requires the seller role (dashboard + listing forms). */
  readonly require?: "authenticated" | "seller";
  readonly children: ReactNode;
};

/**
 * Client-side guard for the seller workflow.
 *
 * `GET /api/users/me` is the authority: 401 redirects to /login, a buyer
 * hitting a seller-only area gets an explanatory card instead. The server
 * enforces the same rules again on every mutation — this gate is UX only.
 * The resolved user is published through context (`useSellerUser`).
 */
export function SellerGate({ require = "seller", children }: SellerGateProps) {
  const router = useRouter();
  const [retryToken, setRetryToken] = useState(0);
  const [state, setState] = useState<GateState>({ phase: "loading" });

  useEffect(() => {
    const controller = new AbortController();

    fetchMe(controller.signal)
      .then((user) => setState({ phase: "ready", user }))
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        if (reason instanceof ApiError && reason.status === 401) {
          setState({ phase: "unauthorized" });
          return;
        }
        setState({
          phase: "error",
          message:
            reason instanceof ApiError
              ? reason.message
              : "Something went wrong while checking your account.",
        });
      });

    return () => controller.abort();
  }, [retryToken]);

  useEffect(() => {
    if (state.phase === "unauthorized") {
      router.replace("/login");
    }
  }, [state, router]);

  if (state.phase === "loading") {
    return (
      <div aria-hidden="true" className="space-y-4">
        <div className="h-8 w-56 animate-pulse rounded bg-zinc-200" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-zinc-200" />
        <div className="h-40 w-full animate-pulse rounded-2xl bg-zinc-100" />
      </div>
    );
  }

  if (state.phase === "error") {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p>{state.message}</p>
          <button
            type="button"
            onClick={() => setRetryToken((token) => token + 1)}
            className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (state.phase === "unauthorized") {
    // Redirecting to /login — render nothing meanwhile.
    return null;
  }

  const { user } = state;
  const isSeller = user.role === "seller";

  if (require === "seller" && !isSeller) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
        <h2 className="text-lg font-semibold text-zinc-900">Seller privileges required</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-500">
          {user.role === "admin"
            ? "Admin accounts moderate listings from the admin queue, not the seller dashboard."
            : "Apply to become a seller first — it only takes a minute and your application is reviewed by our team."}
        </p>
        <Link
          href="/sell"
          className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/30"
        >
          {user.role === "admin" ? "Back to home" : "Apply to sell"}
        </Link>
      </div>
    );
  }

  return <SellerUserContext.Provider value={user}>{children}</SellerUserContext.Provider>;
}
