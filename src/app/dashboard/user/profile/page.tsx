import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard-shell";
import { ProfilePanel } from "@/components/profile-panel";
import { SellerGate } from "@/components/seller-gate";

export const metadata: Metadata = {
  title: "Profile settings",
  description: "Review the account details Bechedaw stores for you.",
};

/** Read-only profile view — the account record comes from the verified API. */
export default function ProfilePage() {
  return (
    <SellerGate require="authenticated">
      <DashboardShell>
        <ProfilePanel />
      </DashboardShell>
    </SellerGate>
  );
}
