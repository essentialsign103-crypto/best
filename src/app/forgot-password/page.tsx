import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { requestPasswordReset } from "@/features/auth/actions";

export const metadata: Metadata = { title: "Reset account password" };

type Search = Promise<{ error?: string; sent?: string }>;

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  return (
    <AuthCard title="Reset your account password" description="Enter your account email. If it can receive a reset link, instructions will be sent there.">
      {params.sent && <p role="status" className="mb-4 rounded-lg border border-emerald-200/10 bg-emerald-200/[0.04] p-3 text-sm text-emerald-100/80">If an account can be recovered, a reset link will arrive by email.</p>}
      {params.error && <p role="alert" className="mb-4 rounded-lg border border-rose-200/10 bg-rose-200/[0.04] p-3 text-sm text-rose-100/80">We could not send a reset request. Please try again later.</p>}
      <form action={requestPasswordReset} className="space-y-4">
        <label className="block text-sm text-slate-300">Email
          <input autoComplete="email" className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-white" name="email" required type="email" />
        </label>
        <button className="w-full rounded-lg bg-emerald-200 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-100" type="submit">Send reset link</button>
      </form>
      <p className="mt-5 text-sm text-slate-400"><Link className="text-emerald-200 hover:text-emerald-100" href="/sign-in">Return to sign in</Link></p>
    </AuthCard>
  );
}
