import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { signIn } from "@/features/auth/actions";

export const metadata: Metadata = { title: "Sign in" };

type Search = Promise<{ error?: string; setup?: string; updated?: string; signedOut?: string }>;

export default async function SignInPage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const message = params.setup
    ? "Authentication is not configured on this deployment yet."
    : params.updated
      ? "Password updated. Sign in with your new account password."
      : params.signedOut
        ? "You have been signed out."
        : params.error
          ? "Unable to sign in with those details. Check them and try again."
          : null;

  return (
    <AuthCard title="Sign in" description="Sign in to your SecureVault account. This account password is separate from any future vault-unlock secret.">
      {message && <p role="status" className="mb-4 rounded-lg border border-white/10 bg-white/[0.03] p-3 text-sm text-slate-300">{message}</p>}
      <form action={signIn} className="space-y-4">
        <label className="block text-sm text-slate-300">Email
          <input autoComplete="email" className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-white" name="email" required type="email" />
        </label>
        <label className="block text-sm text-slate-300">Password
          <input autoComplete="current-password" className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-white" name="password" required type="password" />
        </label>
        <button className="w-full rounded-lg bg-emerald-200 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-100" type="submit">Sign in</button>
      </form>
      <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm text-slate-400">
        <Link className="hover:text-white" href="/forgot-password">Forgot password?</Link>
        <Link className="hover:text-white" href="/register">Create account</Link>
      </div>
    </AuthCard>
  );
}
