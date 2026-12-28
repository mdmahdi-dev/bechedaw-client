"use client";

import Link from "next/link";
import { useState } from "react";
import { Logo } from "./logo";
import { MenuIcon, SearchIcon, XIcon } from "./icons";

const navLinks: readonly { readonly href: string; readonly label: string }[] = [
  { href: "/#categories", label: "Categories" },
  { href: "/#listings", label: "Featured" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#sell", label: "Sell on Bechedaw" },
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
          <Link
            href="/login"
            className="inline-flex items-center rounded-full px-3.5 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-900"
          >
            Login
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center rounded-full bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700"
          >
            Register
          </Link>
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
            <Link
              href="/login"
              onClick={closeMenu}
              className="inline-flex h-11 items-center justify-center rounded-full border border-zinc-200 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
            >
              Login
            </Link>
            <Link
              href="/register"
              onClick={closeMenu}
              className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-600 text-sm font-medium text-white transition hover:bg-emerald-700"
            >
              Register
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
