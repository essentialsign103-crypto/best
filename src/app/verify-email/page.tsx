import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";

export const metadata: Metadata = { title: "Check your email" };

export default function VerifyEmailPage() {
  return (
    <AuthCard title="Check your email" description="If the address can be registered, Supabase will send a verification link. Email delivery and verification require project-side configuration and have not been tested here.">
      <p className="text-sm leading-6 text-slate-400">Open the link from the same address to complete account verification. If no message arrives, check the project’s email provider and redirect URL configuration.</p>
      <Link className="mt-6 inline-flex rounded-lg border border-white/10 px-4 py-3 text-sm text-slate-200 hover:bg-white/[0.04]" href="/sign-in">Return to sign in</Link>
    </AuthCard>
  );
}
