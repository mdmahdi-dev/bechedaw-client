import type { ReactNode } from "react";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";

/**
 * Shared shell for every `/sell` route — application, dashboard, and the
 * listing forms all render inside the same header/footer chrome.
 */
export default function SellLayout({ children }: { readonly children: ReactNode }) {
  return (
    <>
      <Header />
      <main className="flex-1 bg-zinc-50/80">{children}</main>
      <Footer />
    </>
  );
}
