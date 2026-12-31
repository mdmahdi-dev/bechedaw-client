import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard-shell";
import { SellerGate } from "@/components/seller-gate";
import { UserDashboardHome } from "@/components/user-dashboard";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your Bechedaw account overview and quick actions.",
};

/**
 * Buyer/user dashboard home. The gate resolves the verified account
 * (`GET /api/users/me`); the shell renders the shared sidebar/header
 * chrome around the overview.
 */
export default function UserDashboardPage() {
  return (
    <SellerGate require="authenticated">
      <DashboardShell>
        <UserDashboardHome />
      </DashboardShell>
    </SellerGate>
  );
}
