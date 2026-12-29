import type { ReactNode } from "react";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";

/**
 * Shared shell for every `/admin` route — the dashboard renders inside the
 * same header/footer chrome as the rest of the site.
 */
export default function AdminLayout({ children }: { readonly children: ReactNode }) {
  return (
    <>
      <Header />
      <main className="flex-1 bg-zinc-50/80">{children}</main>
      <Footer />
    </>
  );
}
