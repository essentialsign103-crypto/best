import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, KeyRound, LogOut, Mail, ShieldCheck } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { PageIntro, ReadinessBadge } from "@/components/dashboard-content";
import { signOut } from "@/features/auth/actions";
import { requireAuthenticatedUser } from "@/features/auth/require-user";

export const metadata: Metadata = {
  title: "Settings",
  description: "Authenticated SecureVault account settings and supported account-security options.",
};

export default async function SettingsPage() {
  const user = await requireAuthenticatedUser();

  return (
    <DashboardShell pageTitle="Settings" activeHref="/dashboard/settings">
      <div className="space-y-7">
        <PageIntro
          title="Settings"
          description="Manage the authenticated SecureVault account options currently supported by the application."
        />

        <section className="rounded-2xl border border-white/[0.08] bg-[#10151b] p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200/[0.14] bg-emerald-200/[0.05] text-emerald-200">
              <Mail aria-hidden="true" size={18} />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-100">Account</h3>
              <p className="mt-1 text-xs leading-5 text-slate-500">Signed-in Supabase account details.</p>
            </div>
            <div className="ml-auto"><ReadinessBadge status="implemented" /></div>
          </div>
          <dl className="mt-6 grid gap-2 rounded-xl border border-white/[0.07] bg-[#0b1016] p-4 sm:grid-cols-[180px_minmax(0,1fr)] sm:items-center">
            <dt className="text-xs font-medium text-slate-500">Account email</dt>
            <dd className="break-all text-sm text-slate-200">{user.email ?? "Email not provided by the account"}</dd>
          </dl>
        </section>

        <section className="rounded-2xl border border-white/[0.08] bg-[#10151b] p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.025] text-slate-300">
              <ShieldCheck aria-hidden="true" size={18} />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-100">Account security</h3>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                The existing account-password recovery flow applies to your Supabase sign-in account.
              </p>
            </div>
          </div>
          <Link
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/[0.09] bg-white/[0.02] px-4 text-sm font-medium text-slate-300 transition hover:bg-white/[0.05] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
            href="/forgot-password"
          >
            <KeyRound aria-hidden="true" size={16} /> Reset account password <ArrowUpRight aria-hidden="true" size={14} />
          </Link>
          <p className="mt-3 text-xs leading-5 text-slate-600">
            Your account password is separate from a future SecureVault vault master password. Vault master-password setup and changes are not implemented.
          </p>
        </section>

        <section className="rounded-2xl border border-white/[0.08] bg-[#10151b] p-5 sm:p-7">
          <h3 className="text-sm font-semibold text-slate-100">Session</h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">Sign out using the existing server-side Supabase action.</p>
          <form action={signOut} className="mt-4">
            <button className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-rose-200/[0.12] bg-rose-200/[0.035] px-4 text-sm font-medium text-rose-100/85 transition hover:bg-rose-200/[0.07] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200" type="submit">
              <LogOut aria-hidden="true" size={16} /> Sign out
            </button>
          </form>
        </section>
      </div>
    </DashboardShell>
  );
}
