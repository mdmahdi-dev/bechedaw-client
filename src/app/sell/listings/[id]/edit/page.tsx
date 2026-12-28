import type { Metadata } from "next";
import { SellerGate } from "@/components/seller-gate";
import { EditListingPanel } from "@/components/edit-listing-panel";

export const metadata: Metadata = {
  title: "Edit listing",
  description: "Edit one of your listings on Bechedaw.",
};

type EditListingPageProps = {
  readonly params: Promise<{ id: string }>;
};

/**
 * Owner-only edit form. `params` is a Promise in Next 16 — awaiting it
 * opts the route into dynamic rendering, which is fine here: the content
 * is fully client-gated anyway.
 */
export default async function EditListingPage({ params }: EditListingPageProps) {
  const { id } = await params;

  return (
    <SellerGate require="seller">
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Edit listing</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Changes send the listing back to review before it appears in the marketplace again.
        </p>
        <div className="mt-6 rounded-2xl border border-zinc-200 bg-white px-6 py-6">
          <EditListingPanel id={id} />
        </div>
      </div>
    </SellerGate>
  );
}
