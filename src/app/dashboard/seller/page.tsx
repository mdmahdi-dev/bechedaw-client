import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard-shell";
import { SellerOverview } from "@/components/seller-overview";
import { SellerGate } from "@/components/seller-gate";

export const metadata: Metadata = {
  title: "Seller overview",
  description: "Track your listings, sales, and fulfillment at a glance.",
};

export default function SellerDashboardPage() {
  return (
    <SellerGate require="seller">
      <DashboardShell>
        <SellerOverview />
      </DashboardShell>
    </SellerGate>
  );
}
