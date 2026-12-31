"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  Store,
  type LucideIcon,
} from "lucide-react";
import { clearAuthTokenCache, type UserRole } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { dashboardHomeForRole, roleLabel } from "@/lib/routes";
import { Logo } from "./logo";
import { MenuIcon, SearchIcon, XIcon } from "./icons";
import { UserAvatar } from "./user-avatar";

const navLinks: readonly { readonly href: string; readonly label: string }[] = [
  { href: "/#categories", label: "Categories" },
  { href: "/#listings", label: "Featured" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/sell", label: "Sell on Bechedaw" },
];

type SearchFormProps = {
  readonly className?: string;
};

function SearchForm({ className }: SearchFormProps) {
  return (
    <form action="/listings" method="get" className={`relative ${className ?? ""}`}>
      <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
      <input
        type="search"
        name="q"
        placeholder="Search for anything..."
        aria-label="Search listings"
        className="h-11 w-full rounded-full border border-zinc-200 bg-zinc-50 pl-11 pr-4 text-sm text-zinc-900 transition placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
      />
      <button type="submit" className="sr-only">
        Search
      </button>
    </form>
  );
}

type AccountMenuItem = {
  readonly href: string;
  readonly label: string;
  readonly icon: LucideIcon;
};

/**
 * Account-menu entries: the role's dashboard home (resolved from the
 * server-provided session role, never from the URL), the shared personal
 * sections, and My Listings for sellers.
 */
function accountMenuItems(role: UserRole | null | undefined): AccountMenuItem[] {
  const items: AccountMenuItem[] = [
    { href: dashboardHomeForRole(role), label: "Dashboard", icon: LayoutDashboard },
    { href: "/dashboard/user/orders", label: "My Orders", icon: Package },
    { href: "/dashboard/user/profile", label: "Profile Settings", icon: Settings },
  ];

  if (role === "seller") {
    items.push({ href: "/sell/dashboard", label: "My Listings", icon: Store });
  }

  return items;
}

type AuthAreaProps = {
  readonly isMenuOpen?: boolean;
  readonly onNavigate?: () => void;
};

/**
 * Static-shell stand-in for the auth area: `AuthArea` reads `usePathname`,
 * which suspends during prerendering of dynamic routes (e.g. /listings/[id])
 * until the real value streams in.
 */
function AuthAreaFallback() {
  return (
    <div aria-hidden="true" className="h-9 w-40 animate-pulse rounded-full bg-zinc-100" />
  );
}

/**
 * Login/Register for visitors; an avatar dropdown (Dashboard, My Orders,
 * Profile Settings, My Listings for sellers, Sign out) for members on
 * desktop, or a stacked list of the same entries in the mobile menu.
 * While the session query is pending we render a same-size placeholder so
 * SSR markup and the first client render agree (no hydration mismatch).
 */
function AuthArea({ isMenuOpen, onNavigate }: AuthAreaProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { data, isPending } = authClient.useSession();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  // Close the dropdown on outside pointer, Escape, or route change.
  useEffect(() => {
    if (!isDropdownOpen) return;

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Node && !dropdownRef.current?.contains(target)) {
        setIsDropdownOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsDropdownOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isDropdownOpen]);

  // Close the dropdown on navigation (React's "adjust state when a value
  // changes" pattern — guarded, so no effect is needed).
  const [lastPathname, setLastPathname] = useState(pathname);
  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    setIsDropdownOpen(false);
  }

  if (isPending) {
    // Matches the eventual avatar button's footprint closely enough.
    return <div aria-hidden="true" className="h-9 w-40 animate-pulse rounded-full bg-zinc-100" />;
  }

  if (!data) {
    return (
      <>
        <Link
          href="/login"
          onClick={onNavigate}
          className={
            isMenuOpen
              ? "inline-flex h-11 items-center justify-center rounded-full border border-zinc-200 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
              : "inline-flex items-center rounded-full px-3.5 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-900"
          }
        >
          Login
        </Link>
        <Link
          href="/register"
          onClick={onNavigate}
          className={
            isMenuOpen
              ? "inline-flex h-11 items-center justify-center rounded-full bg-emerald-600 text-sm font-medium text-white transition hover:bg-emerald-700"
              : "inline-flex items-center rounded-full bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700"
          }
        >
          Register
        </Link>
      </>
    );
  }

  const menuItems = accountMenuItems(data.user.role);

  async function handleSignOut() {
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

  if (isMenuOpen) {
    return (
      <>
        <div className="flex items-center gap-3 rounded-xl bg-zinc-50 px-3 py-2.5">
          <UserAvatar name={data.user.name} image={data.user.image} size="md" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-zinc-900">{data.user.name}</p>
            <p className="truncate text-xs text-zinc-500">{data.user.email}</p>
          </div>
        </div>
        <nav aria-label="Account" className="flex flex-col gap-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 hover:text-zinc-900"
              >
                <Icon className="h-5 w-5 text-zinc-400" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSigningOut}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-zinc-200 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {isSigningOut ? "Signing out…" : "Sign out"}
        </button>
      </>
    );
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsDropdownOpen((open) => !open)}
        aria-haspopup="menu"
        aria-expanded={isDropdownOpen}
        aria-label="Account menu"
        className="inline-flex items-center gap-2 rounded-full border border-zinc-200 py-1 pl-1 pr-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
      >
        <UserAvatar name={data.user.name} image={data.user.image} size="sm" />
        <span className="hidden max-w-[9rem] truncate md:inline">{data.user.name}</span>
        <ChevronDown
          className={`h-4 w-4 text-zinc-400 transition ${isDropdownOpen ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {isDropdownOpen && (
        <div
          role="menu"
          aria-label="Account"
          className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xl shadow-zinc-900/10"
        >
          <div className="px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-zinc-900">{data.user.name}</p>
            <p className="truncate text-xs text-zinc-500">{data.user.email}</p>
            <span className="mt-1.5 inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
              {roleLabel(data.user.role)}
            </span>
          </div>

          <div className="border-t border-zinc-100 pt-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  role="menuitem"
                  onClick={() => setIsDropdownOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 hover:text-zinc-900"
                >
                  <Icon className="h-4 w-4 text-zinc-400" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="mt-1 border-t border-zinc-100 pt-1">
            <button
              type="button"
              role="menuitem"
              onClick={handleSignOut}
              disabled={isSigningOut}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {isSigningOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const closeMenu = () => {
    setIsMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200/70 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:gap-6 lg:px-8">
        <Logo />

        <nav aria-label="Main" className="hidden items-center lg:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-full px-3 py-2 text-sm font-medium text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <SearchForm className="hidden flex-1 md:flex lg:max-w-md" />

        <div className="ml-auto hidden items-center gap-2 sm:flex">
          <Suspense fallback={<AuthAreaFallback />}>
            <AuthArea />
          </Suspense>
        </div>

        <button
          type="button"
          className="ml-auto inline-flex items-center justify-center rounded-full border border-zinc-200 p-2 text-zinc-700 transition hover:bg-zinc-50 sm:ml-0 md:hidden"
          aria-expanded={isMenuOpen}
          aria-controls="mobile-menu"
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          {isMenuOpen ? <XIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
        </button>
      </div>

      {isMenuOpen && (
        <div id="mobile-menu" className="border-t border-zinc-100 bg-white px-4 py-4 md:hidden">
          <SearchForm className="mb-4" />
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeMenu}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 hover:text-zinc-900"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2 border-t border-zinc-100 pt-4">
            <Suspense fallback={<AuthAreaFallback />}>
              <AuthArea isMenuOpen onNavigate={closeMenu} />
            </Suspense>
          </div>
        </div>
      )}
    </header>
  );
}
