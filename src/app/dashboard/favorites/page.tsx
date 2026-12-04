import type { Metadata } from "next";
import { Star } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { EmptyState, PageIntro } from "@/components/dashboard-content";

export const metadata: Metadata = {
  title: "Favorites",
  description: "SecureVault favorites are unavailable until encrypted vault storage is implemented.",
};

export default function FavoritesPage() {
  return (
    <DashboardShell pageTitle="Favorites" activeHref="/dashboard/favorites">
      <div className="space-y-7">
        <PageIntro
          title="Favorites"
          description="Items you mark as favorites will be collected here after vault storage is ready."
        />
        <EmptyState
          icon={Star}
          title="Favorites are not available yet"
          description="There is no encrypted vault data loaded on this page, so no favorites can be listed. Credentials cannot yet be stored safely, and no example records are being passed off as real data."
        />
      </div>
    </DashboardShell>
  );
}
