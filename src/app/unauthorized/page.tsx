import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export const metadata: Metadata = {
  title: "Unauthorized",
  description: "You don't have access to this area of Bechedaw.",
};

/** Landing page for denied access attempts (403-style account/role mismatches). */
export default function UnauthorizedPage() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-14">
      <div className="mx-auto max-w-lg rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center shadow-sm">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="mt-4 text-sm font-semibold uppercase tracking-wide text-amber-600">403</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900">
          You don&apos;t have access
        </h1>
        <p className="mt-2 text-sm leading-6 text-zinc-500">
          This area is limited to certain account roles. Sign in with an account that has access,
          or head back to the marketplace.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/login"
            className="inline-flex h-10 items-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/30"
          >
            Sign in
          </Link>
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-full border border-zinc-200 bg-white px-5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50"
          >
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
