import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { register } from "@/features/auth/actions";

export const metadata: Metadata = { title: "Create account" };

type Search = Promise<{ error?: string }>;

export default async function RegisterPage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  return (
    <AuthCard title="Create your account" description="Create an account for SecureVault. This does not create a vault or set a vault master password.">
      {params.error && <p role="alert" className="mb-4 rounded-lg border border-rose-200/10 bg-rose-200/[0.04] p-3 text-sm text-rose-100/80">We could not complete that request. Check the form and try again.</p>}
      <form action={register} className="space-y-4">
        <label className="block text-sm text-slate-300">Email
          <input autoComplete="email" className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-white" name="email" required type="email" />
        </label>
        <label className="block text-sm text-slate-300">Account password
          <input autoComplete="new-password" className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-white" minLength={12} name="password" required type="password" />
          <span className="mt-1 block text-xs text-slate-500">At least 12 characters. This is only the Supabase account password.</span>
        </label>
        <button className="w-full rounded-lg bg-emerald-200 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-100" type="submit">Continue</button>
      </form>
      <p className="mt-5 text-sm text-slate-400">Already registered? <Link className="text-emerald-200 hover:text-emerald-100" href="/sign-in">Sign in</Link></p>
    </AuthCard>
  );
}
