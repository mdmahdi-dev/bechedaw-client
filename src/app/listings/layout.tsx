import type { ReactNode } from "react";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";

/**
 * Shared shell for every `/listings` route — keeps the header and footer
 * mounted while `[id]` streams its loading, error, and not-found states.
 */
export default function ListingsLayout({
  children,
}: {
  readonly children: ReactNode;
}) {
  return (
    <>
      <Header />
      <main className="flex-1 bg-zinc-50/80">{children}</main>
      <Footer />
    </>
  );
}
