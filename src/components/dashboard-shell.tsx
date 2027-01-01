"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Store,
  X,
  type LucideIcon,
} from "lucide-react";
import { clearAuthTokenCache, type UserRole } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { dashboardHomeForRole, roleLabel } from "@/lib/routes";
import { Logo } from "./logo";
import { useSellerUser } from "./seller-gate";
import { UserAvatar } from "./user-avatar";

type NavItem = {
  readonly href: string;
  readonly label: string;
  readonly icon: LucideIcon;
};

/**
 * Role-aware sidebar entries: the role's dashboard home plus the personal
 * sections every account shares. Buyers also get the seller application;
 * sellers get a shortcut to their listing manager.
 */
function navItemsForRole(role: UserRole | null): NavItem[] {
  const items: NavItem[] = [
    { href: dashboardHomeForRole(role), label: "Dashboard", icon: LayoutDashboard },
    { href: "/dashboard/user/orders", label: "My Orders", icon: Package },
  ];

  if (role === "buyer") {
    items.push({ href: "/dashboard/user/become-seller", label: "Become a seller", icon: Store });
  } else if (role === "seller") {
    items.push({ href: "/sell/dashboard", label: "My Listings", icon: ShoppingBag });
    items.push({ href: "/dashboard/seller/sales", label: "My Sales", icon: Package });
  }

  items.push({ href: "/dashboard/user/profile", label: "Profile settings", icon: Settings });
  return items;
}

type NavLinkProps = {
  readonly item: NavItem;
  readonly active: boolean;
  readonly onNavigate?: () => void;
};

/** One sidebar row with an active indicator (emerald tint + `aria-current`). */
function NavLink({ item, active, onNavigate }: NavLinkProps) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-xl border-l-2 px-3 py-2.5 text-sm font-medium transition ${
        active
          ? "border-emerald-600 bg-emerald-50 text-emerald-700"
          : "border-transparent text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
      }`}
    >
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

type DashboardShellProps = {
  readonly children: ReactNode;
};

/**
 * Shared chrome for every `/dashboard/*` route: a sidebar (a slide-over
 * drawer below `lg`), a sticky header with the verified account's
 * information, and a sign-out action.
 *
 * The shell reads the account through `useSellerUser`, so it must render
 * inside a `<SellerGate>` — `GET /api/users/me` is the authority for the
 * role that shapes the navigation.
 */
export function DashboardShell({ children }: DashboardShellProps) {
  const user = useSellerUser();
  const router = useRouter();
  const pathname = usePathname();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const navItems = navItemsForRole(user.role);
  const activeItem = navItems.find((item) => item.href === pathname) ?? navItems[0];

  // Close the mobile drawer on navigation (React's "adjust state when a
  // value changes" pattern — guarded, so no effect is needed).
  const [lastPathname, setLastPathname] = useState(pathname);
  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    setIsDrawerOpen(false);
  }

  // Escape closes the drawer while it is open.
  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsDrawerOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isDrawerOpen]);

  // Lock background scrolling while the drawer is open.
  useEffect(() => {
    if (!isDrawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isDrawerOpen]);

  async function handleSignOut(): Promise<void> {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      clearAuthTokenCache();
      await authClient.signOut();
      router.push("/");
      router.refresh();
    } finally {
      clearAuthTokenCache();
      setIsSigningOut(false);
    }
  }

  const closeDrawer = () => setIsDrawerOpen(false);

  const navList = (
    <nav aria-label="Dashboard" className="flex-1 space-y-1 overflow-y-auto p-3">
      {navItems.map((item) => (
        <NavLink
          key={item.href}
          item={item}
          active={item.href === pathname}
          onNavigate={closeDrawer}
        />
      ))}
    </nav>
  );

  const backToMarketplace = (
    <Link
      href="/listings"
      onClick={closeDrawer}
      className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-500 transition hover:bg-zinc-50 hover:text-zinc-800"
    >
      <ArrowLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
      Back to marketplace
    </Link>
  );

  return (
    <div className="flex min-h-screen bg-zinc-50/80">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-zinc-200 bg-white lg:flex">
        <div className="flex h-16 shrink-0 items-center border-b border-zinc-100 px-5">
          <Logo />
        </div>
        {navList}
        <div className="shrink-0 border-t border-zinc-100 p-3">{backToMarketplace}</div>
      </aside>

      {/* Content column */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-zinc-200 bg-white/90 px-4 backdrop-blur-md sm:px-6">
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            aria-label="Open navigation"
            aria-expanded={isDrawerOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 text-zinc-700 transition hover:bg-zinc-50 lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <p className="hidden text-sm font-semibold text-zinc-700 lg:block">{activeItem.label}</p>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <UserAvatar name={user.name} image={user.image} size="md" />
              <div className="hidden min-w-0 text-left sm:block">
                <p className="max-w-[10rem] truncate text-sm font-semibold text-zinc-900">
                  {user.name}
                </p>
                <p className="text-xs text-zinc-500">{roleLabel(user.role)}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isSigningOut}
              aria-label="Sign out"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-zinc-200 px-3 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-60 sm:px-4"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">
                {isSigningOut ? "Signing out…" : "Sign out"}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>

      {/* Mobile slide-over drawer */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard navigation"
        >
          <button
            type="button"
            aria-label="Close navigation"
            onClick={closeDrawer}
            className="absolute inset-0 bg-zinc-900/40"
          />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col bg-white shadow-2xl">
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-zinc-100 px-4">
              <Logo />
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close navigation"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 text-zinc-700 transition hover:bg-zinc-50"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {navList}

            <div className="shrink-0 space-y-3 border-t border-zinc-100 p-4">
              <div className="flex min-w-0 items-center gap-3">
                <UserAvatar name={user.name} image={user.image} size="md" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-zinc-900">{user.name}</p>
                  <p className="truncate text-xs text-zinc-500">{user.email}</p>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                {backToMarketplace}
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={isSigningOut}
                  className="flex items-center gap-3 rounded-xl border border-zinc-200 px-3 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-60"
                >
                  <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
                  {isSigningOut ? "Signing out…" : "Sign out"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
