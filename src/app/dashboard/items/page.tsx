import type { Metadata } from "next";
import Link from "next/link";
import { FileKey2, WandSparkles } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { EmptyState, PageIntro } from "@/components/dashboard-content";

export const metadata: Metadata = {
  title: "All Items",
  description: "SecureVault item list is unavailable until encrypted vault storage is implemented.",
};

export default function AllItemsPage() {
  return (
    <DashboardShell pageTitle="All Items" activeHref="/dashboard/items">
      <div className="space-y-7">
        <PageIntro
          title="All Items"
          description="A future encrypted vault will organize your logins and secure notes here."
        />
        <EmptyState
          icon={FileKey2}
          title="Encrypted vault storage is not available yet"
          description="This page does not load or store credentials. Until the reviewed encryption design is implemented, credentials cannot be safely saved here. No sample records are shown."
        >
          <Link
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-emerald-200/15 bg-emerald-200/[0.05] px-3.5 text-sm font-medium text-emerald-100 transition hover:bg-emerald-200/[0.1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
            href="/dashboard/password-generator"
          >
            <WandSparkles aria-hidden="true" size={15} /> Use the local password generator
          </Link>
        </EmptyState>
      </div>
    </DashboardShell>
  );
}
