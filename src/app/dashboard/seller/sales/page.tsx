import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard-shell";
import { SellerGate } from "@/components/seller-gate";
import { SellerSalesPanel } from "@/components/seller-sales-panel";

export const metadata: Metadata = {
  title: "My sales",
  description: "Review orders for your listings and update fulfillment status.",
};

export default function SellerSalesPage() {
  return (
    <SellerGate require="seller">
      <DashboardShell>
        <SellerSalesPanel />
      </DashboardShell>
    </SellerGate>
  );
}
