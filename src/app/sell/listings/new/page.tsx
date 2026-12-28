import type { Metadata } from "next";
import { SellerGate } from "@/components/seller-gate";
import { CreateListingPanel } from "@/components/create-listing-panel";

export const metadata: Metadata = {
  title: "Create listing",
  description: "Publish a new listing on Bechedaw.",
};

export default function NewListingPage() {
  return (
    <SellerGate require="seller">
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Create listing</h1>
        <p className="mt-1 text-sm text-zinc-500">
          New listings start as <strong>pending</strong> and appear in the marketplace once a
          moderator approves them.
        </p>
        <div className="mt-6 rounded-2xl border border-zinc-200 bg-white px-6 py-6">
          <CreateListingPanel />
        </div>
      </div>
    </SellerGate>
  );
}
