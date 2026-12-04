import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  FileKey2,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
  Star,
  WandSparkles,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";

export const metadata: Metadata = {
  title: "Overview",
  description: "SecureVault account dashboard. Vault storage and encryption are not yet available.",
};

const stats = [
  { label: "Vault items", value: "—", note: "Vault not configured", icon: FileKey2 },
  { label: "Favorites", value: "—", note: "No item data loaded", icon: Star },
  { label: "Security status", value: "Not assessed", note: "No security scan has run", icon: ShieldCheck },
];

const actions = [
  { label: "View all items", description: "Open the honest vault-storage pending state", href: "/dashboard/items", icon: FileKey2 },
  { label: "Generate a password", description: "Create a random password locally", href: "/dashboard/password-generator", icon: WandSparkles },
  { label: "Review security", description: "Check account and implementation readiness", href: "/dashboard/security", icon: ShieldCheck },
];

export default function DashboardPage() {
  return (
    <DashboardShell pageTitle="Overview" activeHref="/dashboard">
      <div className="space-y-7 sm:space-y-9">
        <section className="relative isolate overflow-hidden rounded-[1.6rem] border border-white/[0.09] bg-[linear-gradient(115deg,rgba(18,30,27,0.98),rgba(15,20,27,0.96)_58%,rgba(17,21,28,0.96))] p-5 sm:p-8 lg:p-10">
          <div className="pointer-events-none absolute -right-20 -top-36 -z-10 size-[27rem] rounded-full bg-emerald-300/[0.08] blur-[90px]" aria-hidden="true" />
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200/[0.14] bg-emerald-200/[0.06] px-3 py-1.5 text-[11px] font-medium tracking-wide text-emerald-100/85">
              <span className="size-1.5 rounded-full bg-emerald-300" aria-hidden="true" />
              ACCOUNT CONNECTED
            </span>
            <span className="rounded-full border border-amber-200/[0.14] bg-amber-200/[0.045] px-3 py-1.5 text-[11px] font-medium tracking-wide text-amber-100/75">
              VAULT NOT SET UP
            </span>
          </div>
          <div className="mt-7 grid items-end gap-7 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div className="max-w-2xl">
              <p className="text-sm text-slate-400">Your personal workspace</p>
              <h2 className="mt-2 text-3xl font-medium tracking-[-0.055em] text-white sm:text-4xl lg:text-[2.8rem]">A clearer view of your security.</h2>
              <p className="mt-4 max-w-xl text-sm leading-6 text-slate-400 sm:text-base sm:leading-7">
                Your account is ready. Set up the vault in a future release to manage encrypted items and security tools. No credentials are currently stored or loaded.
              </p>
            </div>
            <Link className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/[0.09] bg-white/[0.035] px-4 text-sm font-medium text-slate-300 transition hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200" href="/dashboard/security">
              View implementation status <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>
          <div className="mt-8 flex items-center gap-2 border-t border-white/[0.07] pt-5 text-xs leading-5 text-slate-500">
            <LockKeyhole aria-hidden="true" className="shrink-0 text-amber-200/75" size={15} />
            Account authentication is active; zero-knowledge encryption and vault storage are not implemented.
          </div>
        </section>

        <section aria-label="Vault overview statistics">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold tracking-[-0.02em] text-white">Vault overview</h2>
              <p className="mt-1 text-xs text-slate-500">Stats appear once vault functionality is available.</p>
            </div>
            <span className="hidden rounded-lg border border-white/[0.07] px-2.5 py-1.5 text-[10px] font-medium uppercase tracking-wide text-slate-600 sm:inline-flex">Not configured</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {stats.map(({ label, value, note, icon: Icon }) => (
              <article key={label} className="rounded-2xl border border-white/[0.08] bg-[#10151b] p-5 transition-colors hover:border-white/[0.12] sm:p-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-300">{label}</p>
                  <span className="flex size-9 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.025] text-slate-400"><Icon aria-hidden="true" size={17} strokeWidth={1.8} /></span>
                </div>
                <p className="mt-5 text-2xl font-semibold tracking-[-0.04em] text-slate-100">{value}</p>
                <p className="mt-1.5 text-xs text-slate-500">{note}</p>
              </article>
            ))}
          </div>
        </section>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(290px,0.8fr)]">
          <section aria-labelledby="activity-heading" className="rounded-2xl border border-white/[0.08] bg-[#10151b] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="activity-heading" className="text-base font-semibold tracking-[-0.02em] text-white">Recent activity</h2>
                <p className="mt-1 text-xs text-slate-500">Security events will appear here when available.</p>
              </div>
              <span className="flex size-9 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.025] text-slate-500"><Activity aria-hidden="true" size={17} /></span>
            </div>
            <div className="mt-6 flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.09] bg-white/[0.012] px-5 text-center">
              <span className="flex size-10 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.025] text-slate-500"><Activity aria-hidden="true" size={18} /></span>
              <p className="mt-3 text-sm font-medium text-slate-300">Nothing to show yet</p>
              <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">No activity is recorded in this preview. This is not a security scan or an assessment of your account.</p>
            </div>
          </section>

          <section aria-labelledby="quick-actions-heading" className="rounded-2xl border border-white/[0.08] bg-[#10151b] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="quick-actions-heading" className="text-base font-semibold tracking-[-0.02em] text-white">Quick actions</h2>
                <p className="mt-1 text-xs text-slate-500">Available account tools and honest pending states.</p>
              </div>
              <KeyRound aria-hidden="true" className="mt-1 text-slate-500" size={17} />
            </div>
            <div className="mt-5 space-y-2">
              {actions.map(({ label, description, href, icon: Icon }) => (
                <Link key={label} className="flex min-h-[58px] w-full items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.018] px-3.5 text-left transition hover:border-white/[0.12] hover:bg-white/[0.035] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200" href={href}>
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.025] text-slate-400"><Icon aria-hidden="true" size={16} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-slate-300">{label}</span>
                    <span className="mt-0.5 block truncate text-[11px] text-slate-500">{description}</span>
                  </span>
                  <ArrowUpRight aria-hidden="true" className="text-slate-600" size={15} />
                </Link>
              ))}
            </div>
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-200/[0.035] px-3.5 py-3 text-[11px] leading-5 text-slate-500">
              <ShieldCheck aria-hidden="true" className="mt-0.5 shrink-0 text-amber-200/70" size={14} />
              The password generator works locally. Credential storage and vault operations remain inactive.
            </div>
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-5 text-xs text-slate-600">
          <span className="inline-flex items-center gap-2"><ShieldCheck aria-hidden="true" size={14} /> Account session verified on the server</span>
          <Link className="inline-flex items-center gap-1.5 rounded-md text-slate-500 transition hover:text-slate-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-200" href="/">
            SecureVault overview <ArrowUpRight aria-hidden="true" size={13} />
          </Link>
        </div>
      </div>
    </DashboardShell>
  );
}
