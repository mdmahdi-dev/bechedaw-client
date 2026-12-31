"use client";

import Link from "next/link";
import {
  BadgeCheck,
  Clock,
  Mail,
  ShieldCheck,
  ShoppingBag,
  Store,
  User,
  type LucideIcon,
} from "lucide-react";
import { roleLabel } from "@/lib/routes";
import { useSellerUser } from "./seller-gate";
import { UserAvatar } from "./user-avatar";

/** Compact date for account rows (UTC-safe, no time component). */
function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

type DetailRowProps = {
  readonly label: string;
  readonly value: string;
  readonly icon: LucideIcon;
};

function DetailRow({ label, value, icon: Icon }: DetailRowProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
      <dt className="flex items-center gap-2 text-sm text-zinc-500">
        <Icon className="h-4 w-4 text-zinc-400" aria-hidden="true" />
        {label}
      </dt>
      <dd className="text-sm font-medium text-zinc-900">{value}</dd>
    </div>
  );
}

/**
 * Body of `/dashboard/user/profile`: the verified account record from
 * `GET /api/users/me`, read-only — the client never mutates auth data
 * that the server owns.
 */
export function ProfilePanel() {
  const user = useSellerUser();
  const role = user.role;
  const isSeller = role === "seller";
  const isAdmin = role === "admin";

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Profile settings</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Your account details exactly as Bechedaw stores them.
        </p>
      </div>

      <section className="mt-6 rounded-2xl border border-zinc-200 bg-white p-6">
        <div className="flex flex-wrap items-center gap-4">
          <UserAvatar name={user.name} image={user.image} size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-lg font-semibold text-zinc-900">{user.name}</h2>
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                {roleLabel(role)}
              </span>
            </div>
            <p className="truncate text-sm text-zinc-500">{user.email}</p>
          </div>
        </div>

        <dl className="mt-6 divide-y divide-zinc-100 border-t border-zinc-100">
          <DetailRow label="Full name" value={user.name} icon={User} />
          <DetailRow label="Email address" value={user.email} icon={Mail} />
          <DetailRow label="Account role" value={roleLabel(role)} icon={ShieldCheck} />
          <DetailRow
            label="Email status"
            value={user.emailVerified ? "Verified" : "Not verified"}
            icon={BadgeCheck}
          />
          <DetailRow label="Member since" value={formatDate(user.createdAt)} icon={Clock} />
        </dl>
      </section>

      {/* Role-specific shortcut */}
      <section className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-6">
        <h2 className="text-base font-semibold text-zinc-900">
          {isAdmin ? "Administrating Bechedaw" : isSeller ? "Selling on Bechedaw" : "Ready to sell?"}
        </h2>
        <p className="mt-1.5 max-w-xl text-sm leading-6 text-zinc-500">
          {isAdmin
            ? "Seller applications and listing moderation live in the admin dashboard."
            : isSeller
              ? "Your listings, moderation status, and store tools live in the seller dashboard."
              : "Apply once and our team reviews your store application — then you can publish listings."}
        </p>
        <Link
          href={
            isAdmin ? "/dashboard/admin" : isSeller ? "/sell/dashboard" : "/dashboard/user/become-seller"
          }
          className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/30"
        >
          {isAdmin ? (
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          ) : isSeller ? (
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Store className="h-4 w-4" aria-hidden="true" />
          )}
          {isAdmin
            ? "Open admin dashboard"
            : isSeller
              ? "Open seller dashboard"
              : "Become a seller"}
        </Link>
      </section>

      <p className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-xs leading-5 text-zinc-500">
        Your name and email are managed through your login account. Editing profile details isn&apos;t
        available yet — if something needs changing, contact the Bechedaw team.
      </p>
    </div>
  );
}
