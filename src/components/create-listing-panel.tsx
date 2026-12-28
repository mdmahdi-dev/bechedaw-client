"use client";

import { useRouter } from "next/navigation";
import { ListingForm } from "@/components/listing-form";

/** Create form that returns to the dashboard with a notice on success. */
export function CreateListingPanel() {
  const router = useRouter();

  return (
    <ListingForm
      mode="create"
      onSaved={() => router.push("/sell/dashboard?notice=created")}
      onCancel={() => router.push("/sell/dashboard")}
    />
  );
}
