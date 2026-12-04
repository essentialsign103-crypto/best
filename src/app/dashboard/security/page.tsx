import type { Metadata } from "next";
import { Activity, FileLock2, Fingerprint, KeyRound, LifeBuoy, Smartphone, WalletCards } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { PageIntro, ReadinessBadge, type ReadinessStatus } from "@/components/dashboard-content";

export const metadata: Metadata = {
  title: "Security Center",
  description: "Current SecureVault implementation readiness; no security score or audit is claimed.",
};

const readiness: ReadonlyArray<{
  title: string;
  status: ReadinessStatus;
  detail: string;
  icon: typeof Fingerprint;
}> = [
  {
    title: "Account authentication",
    status: "implemented",
    detail: "Supabase Auth registration, sign-in, session refresh, and server-side dashboard protection exist in application code. Provider email delivery and account policies are not certified by this page.",
    icon: Fingerprint,
  },
  {
    title: "Vault encryption",
    status: "pending",
    detail: "Client-side vault encryption and encrypted credential storage are not implemented. This application does not claim zero-knowledge protection.",
    icon: FileLock2,
  },
  {
    title: "Argon2id verification · FIND-H2",
    status: "blocked",
    detail: "No candidate has passed the required conformance and review gate. FIND-H2 remains open; Argon2id implementation is not authorized.",
    icon: KeyRound,
  },
  {
    title: "Recovery readiness",
    status: "pending",
    detail: "Recovery-key generation, verification, and recovery flows are not implemented.",
    icon: LifeBuoy,
  },
  {
    title: "Device management",
    status: "pending",
    detail: "No trusted-device registry, device verification, or remote revocation capability is implemented.",
    icon: Smartphone,
  },
  {
    title: "Encrypted backups",
    status: "pending",
    detail: "Encrypted backup export, import, and integrity validation are not implemented.",
    icon: WalletCards,
  },
  {
    title: "Encryption writes · FIND-H3",
    status: "blocked",
    detail: "FIND-H3 remains open as a separate mandatory design gate before any encryption writes. No vault encryption writes are implemented.",
    icon: FileLock2,
  },
];

export default function SecurityCenterPage() {
  return (
    <DashboardShell pageTitle="Security Center" activeHref="/dashboard/security">
      <div className="space-y-7">
        <PageIntro
          title="Security Center"
          description="A read-only summary of what the current application code supports. It is not a security scan, external account audit, or a score."
        />

        <section aria-label="Security readiness" className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#10151b]">
          <div className="flex items-start gap-3 border-b border-white/[0.07] p-5 sm:p-6">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-amber-200/[0.12] bg-amber-200/[0.04] text-amber-100/80">
              <Activity aria-hidden="true" size={18} />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-100">Implementation readiness</h3>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                No numeric security score is available. The statuses below describe implementation state only.
              </p>
            </div>
          </div>
          <ul className="divide-y divide-white/[0.06]">
            {readiness.map(({ title, status, detail, icon: Icon }) => (
              <li key={title} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:px-6">
                <div className="flex min-w-0 items-start gap-3">
                  <Icon aria-hidden="true" className="mt-0.5 shrink-0 text-slate-500" size={17} strokeWidth={1.8} />
                  <div>
                    <h4 className="text-sm font-medium text-slate-200">{title}</h4>
                    <p className="mt-1.5 max-w-3xl text-xs leading-5 text-slate-500">{detail}</p>
                  </div>
                </div>
                <ReadinessBadge status={status} />
              </li>
            ))}
          </ul>
        </section>

        <p className="rounded-xl border border-white/[0.06] bg-white/[0.015] px-4 py-3 text-xs leading-5 text-slate-600">
          This status page does not inspect your Supabase project settings, run a vulnerability scan, or prove the security of a deployed build. No production-security or zero-knowledge claim is made.
        </p>
      </div>
    </DashboardShell>
  );
}
