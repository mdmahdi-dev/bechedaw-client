import Link from "next/link";
import { Logo } from "./logo";

type FooterLink = {
  readonly label: string;
  readonly href: string;
};

type FooterColumn = {
  readonly heading: string;
  readonly links: readonly FooterLink[];
};

const footerColumns: readonly FooterColumn[] = [
  {
    heading: "Marketplace",
    links: [
      { label: "Browse all listings", href: "/listings" },
      { label: "Categories", href: "/#categories" },
      { label: "Featured today", href: "/#listings" },
      { label: "How it works", href: "/#how-it-works" },
      { label: "Sell on Bechedaw", href: "/#sell" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About us", href: "/about" },
      { label: "Careers", href: "/careers" },
      { label: "Blog", href: "/blog" },
      { label: "Press", href: "/press" },
    ],
  },
  {
    heading: "Support",
    links: [
      { label: "Help center", href: "/help" },
      { label: "Safety tips", href: "/safety" },
      { label: "Contact us", href: "/contact" },
      { label: "FAQ", href: "/faq" },
    ],
  },
];

const legalLinks: readonly FooterLink[] = [
  { label: "Terms of service", href: "/terms" },
  { label: "Privacy policy", href: "/privacy" },
];

export function Footer() {
  return (
    <footer className="bg-zinc-950 text-zinc-400">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo className="text-white" />
            <p className="mt-4 max-w-sm text-sm leading-6">
              Bechedaw is the community marketplace for buying and selling great things locally.
              Simple listings, direct chats, and safer meetups.
            </p>
          </div>

          {footerColumns.map((column) => (
            <nav key={column.heading} aria-label={column.heading} className="lg:col-span-2">
              <h3 className="text-sm font-semibold text-white">{column.heading}</h3>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-zinc-400 transition hover:text-emerald-400"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold text-white">Get started</h3>
            <p className="mt-4 text-sm leading-6">
              Join the community and start trading today.
            </p>
            <Link
              href="/register"
              className="mt-4 inline-flex h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-medium text-white transition hover:bg-emerald-500"
            >
              Create account
            </Link>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-zinc-800 pt-8 sm:flex-row">
          <p className="text-xs text-zinc-500">© 2026 Bechedaw. All rights reserved.</p>
          <ul className="flex items-center gap-5">
            {legalLinks.map((link) => (
              <li key={link.label}>
                <Link
                  href={link.href}
                  className="text-xs text-zinc-500 transition hover:text-zinc-300"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
