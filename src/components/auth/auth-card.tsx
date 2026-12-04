import type { ReactNode } from "react";
import Link from "next/link";

export function AuthCard({ title, description, children }: Readonly<{
  title: string;
  description: string;
  children: ReactNode;
}>) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center px-5 py-12">
      <Link href="/" className="mb-8 text-sm font-semibold tracking-wide text-emerald-200">
        SecureVault
      </Link>
      <section className="rounded-2xl border border-white/[0.09] bg-[#0d1219] p-6 shadow-2xl sm:p-8">
        <h1 className="text-2xl font-medium tracking-tight text-white">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
        <div className="mt-6">{children}</div>
      </section>
      <p className="mt-5 text-center text-xs leading-5 text-slate-600">
        Account authentication only. Vault encryption and storage are not implemented.
      </p>
    </main>
  );
}
