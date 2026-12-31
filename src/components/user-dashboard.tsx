"use client";

import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  type LucideIcon,
} from "lucide-react";
import { roleLabel } from "@/lib/routes";
import type { UserRole } from "@/lib/api";
import { useSellerUser } from "./seller-gate";
import { UserAvatar } from "./user-avatar";

type QuickLink = {
  readonly href: string;
  readonly label: string;
  readonly description: string;
  readonly icon: LucideIcon;
};

/** Role-aware shortcuts shown on the buyer/user dashboard home. */
function quickLinksForRole(role: UserRole | null): QuickLink[] {
  const links: QuickLink[] = [];

  if (role === "seller") {
    links.push({
      href: "/sell/dashboard",
      label: "My listings",
      description: "Manage listings and track their moderation status.",
      icon: ShoppingBag,
    });
  } else if (role === "admin") {
    links.push({
      href: "/dashboard/admin",
      label: "Admin dashboard",
      description: "Review applications and moderate listings.",
      icon: ShieldCheck,
    });
  } else {
    links.push({
      href: "/dashboard/user/become-seller",
      label: "Become a seller",
      description: "Apply to open your store on Bechedaw.",
      icon: Store,
    });
  }

  links.push(
    {
      href: "/dashboard/user/orders",
      label: "My orders",
      description: "See the orders connected to your account.",
      icon: Package,
    },
    {
      href: "/dashboard/user/profile",
      label: "Profile settings",
      description: "Review your account details.",
      icon: Settings,
    },
    {
      href: "/listings",
      label: "Browse listings",
      description: "Discover deals from your community.",
      icon: ArrowRight,
    }
  );

  return links;
}

/** Compact date for dense dashboard rows (UTC-safe, no time component). */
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

/**
 * Home body of `/dashboard/user`: a welcome header, an account overview
 * card, and role-aware quick links. Everything shown here is read from
 * the verified `GET /api/users/me` payload via `useSellerUser`.
 */
export function UserDashboardHome() {
  const user = useSellerUser();
  const firstName = user.name.trim().split(/\s+/)[0] ?? user.name;
  const quickLinks = quickLinksForRole(user.role);

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Welcome back, {firstName}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Your Bechedaw account at a glance — jump into any section below.
        </p>
      </div>

      {/* Account overview */}
      <section className="mt-6 rounded-2xl border border-zinc-200 bg-white p-6">
        <div className="flex flex-wrap items-center gap-4">
          <UserAvatar name={user.name} image={user.image} size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-lg font-semibold text-zinc-900">{user.name}</h2>
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                {roleLabel(user.role)}
              </span>
            </div>
            <p className="truncate text-sm text-zinc-500">{user.email}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1">
                <BadgeCheck
                  className={`h-3.5 w-3.5 ${user.emailVerified ? "text-emerald-600" : "text-zinc-400"}`}
                  aria-hidden="true"
                />
                {user.emailVerified ? "Email verified" : "Email not verified"}
              </span>
              <span>Member since {formatDate(user.createdAt)}</span>
            </p>
          </div>
        </div>
      </section>

      {/* Quick links */}
      <h2 className="mt-8 text-base font-semibold text-zinc-900">Quick actions</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {quickLinks.map((link) => {
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className="group rounded-2xl border border-zinc-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3 flex items-center gap-1 text-sm font-semibold text-zinc-900">
                {link.label}
                <ArrowRight
                  className="h-3.5 w-3.5 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-600"
                  aria-hidden="true"
                />
              </p>
              <p className="mt-1 text-sm leading-6 text-zinc-500">{link.description}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
