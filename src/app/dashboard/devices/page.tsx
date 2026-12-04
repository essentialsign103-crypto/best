import type { Metadata } from "next";
import { ShieldAlert, Smartphone } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { EmptyState, PageIntro, ReadinessBadge } from "@/components/dashboard-content";

export const metadata: Metadata = {
  title: "Trusted Devices",
  description: "Trusted-device management is pending its security design and implementation.",
};

export default function TrustedDevicesPage() {
  return (
    <DashboardShell pageTitle="Trusted Devices" activeHref="/dashboard/devices">
      <div className="space-y-7">
        <PageIntro
          title="Trusted Devices"
          description="Device trust requires a dedicated security design; account sessions alone are not device verification."
        />
        <div className="flex items-center gap-3 rounded-2xl border border-amber-200/[0.12] bg-amber-200/[0.035] p-4 sm:p-5">
          <ShieldAlert aria-hidden="true" className="shrink-0 text-amber-100/75" size={18} />
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-medium text-amber-50/90">Device management is pending</h3>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              No application device registry, trust verification, device activity history, or remote revocation is available.
            </p>
          </div>
          <ReadinessBadge status="pending" />
        </div>
        <EmptyState
          icon={Smartphone}
          title="No trusted-device records are available"
          description="SecureVault does not create placeholder device entries. Supabase account authentication does not, by itself, verify a device for vault access or provide this page with reliable remote device revocation."
        />
      </div>
    </DashboardShell>
  );
}
