import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { updatePassword } from "@/features/auth/actions";

export const metadata: Metadata = { title: "Choose a new password" };

type Search = Promise<{ error?: string }>;

export default async function UpdatePasswordPage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  return (
    <AuthCard title="Choose a new account password" description="This updates your Supabase account password only. It does not create or change a vault master password.">
      {params.error && <p role="alert" className="mb-4 rounded-lg border border-rose-200/10 bg-rose-200/[0.04] p-3 text-sm text-rose-100/80">That reset link may be invalid or expired. Request another link and try again.</p>}
      <form action={updatePassword} className="space-y-4">
        <label className="block text-sm text-slate-300">New password
          <input autoComplete="new-password" className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-white" minLength={12} name="password" required type="password" />
        </label>
        <label className="block text-sm text-slate-300">Confirm new password
          <input autoComplete="new-password" className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-white" minLength={12} name="confirmPassword" required type="password" />
        </label>
        <button className="w-full rounded-lg bg-emerald-200 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-100" type="submit">Update password</button>
      </form>
    </AuthCard>
  );
}
