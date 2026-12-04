import {
  ArrowDownRight,
  ArrowRight,
  Fingerprint,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import Link from "next/link";

const principles = [
  {
    number: "01",
    icon: LockKeyhole,
    title: "Private by architecture",
    description:
      "The target design keeps decrypted vault contents and key material in the owner’s browser. That protection is planned, not active in this foundation.",
  },
  {
    number: "02",
    icon: KeyRound,
    title: "One owner, clear control",
    description:
      "A deliberately personal vault with a separate account identity and vault-unlock boundary. Shared-vault behavior is not implemented.",
  },
  {
    number: "03",
    icon: Smartphone,
    title: "Recovery without shortcuts",
    description:
      "Recovery keys, trusted-device controls, and encrypted backups are part of the roadmap. None are represented as working features yet.",
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col px-5 sm:px-8 lg:px-12">
      <header className="flex h-[76px] items-center justify-between border-b border-white/[0.08]">
        <Link className="group flex items-center gap-3" href="/" aria-label="SecureVault home">
          <span className="flex size-9 items-center justify-center rounded-xl border border-emerald-200/20 bg-emerald-300/[0.08] text-[var(--accent)]">
            <ShieldCheck aria-hidden="true" size={19} strokeWidth={1.8} />
          </span>
          <span className="text-[15px] font-semibold tracking-[0.015em]">SecureVault</span>
        </Link>
        <div className="hidden items-center gap-2 rounded-full border border-white/[0.09] bg-white/[0.025] px-3 py-1.5 text-xs text-[var(--muted)] sm:flex">
          <span className="size-1.5 rounded-full bg-amber-300" aria-hidden="true" />
          Foundation preview · vault features inactive
        </div>
        <div className="flex items-center gap-2">
          <Link className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3.5 py-2 text-sm text-slate-200 transition hover:border-white/20 hover:bg-white/[0.04]" href="/sign-in">
            Sign in <ArrowRight aria-hidden="true" size={15} />
          </Link>
          <Link className="hidden rounded-lg bg-[var(--accent)] px-3.5 py-2 text-sm font-semibold text-[#07130c] transition hover:bg-[#b8f7d5] sm:inline-flex" href="/register">
            Create account
          </Link>
        </div>
      </header>

      <section className="relative grid flex-1 items-center gap-12 py-16 md:grid-cols-[1.12fr_0.88fr] md:py-24 lg:gap-20">
        <div className="relative z-10 max-w-2xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-emerald-100/15 bg-emerald-200/[0.055] px-3 py-1.5 text-xs font-medium tracking-wide text-emerald-100/85">
            <Fingerprint aria-hidden="true" size={14} />
            PERSONAL SECURITY, BY DESIGN
          </div>
          <h1 className="max-w-[680px] text-[clamp(3.2rem,7vw,6.8rem)] leading-[0.94] font-medium tracking-[-0.075em] text-white">
            One vault.
            <br />
            <span className="text-[var(--accent)]">Every password.</span>
          </h1>
          <p className="mt-7 max-w-xl text-base leading-7 text-slate-400 sm:text-lg sm:leading-8">
            A calm, considered home for the credentials that matter. SecureVault is being built for one owner, with privacy and recovery treated as architecture—not afterthoughts.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-[#07130c] transition hover:bg-[#b8f7d5]"
              href="/sign-in"
            >
              Sign in to SecureVault <ArrowRight aria-hidden="true" size={16} />
            </Link>
            <a
              className="inline-flex items-center gap-2 rounded-lg px-4 py-3 text-sm text-slate-300 transition hover:bg-white/[0.04]"
              href="#principles"
            >
              Explore the principles <ArrowDownRight aria-hidden="true" size={16} />
            </a>
          </div>
          <p className="mt-5 text-xs leading-5 text-slate-500">
            Account access requires development Supabase configuration. No vault data or encryption operation is active.
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[470px] md:justify-self-end">
          <div className="absolute -inset-10 rounded-full bg-emerald-300/[0.055] blur-3xl" aria-hidden="true" />
          <div className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0d1219]/95 p-5 shadow-[0_32px_100px_-42px_rgba(65,175,119,0.24)] sm:p-7">
            <div className="flex items-start justify-between gap-5">
              <div>
                <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
                  <LockKeyhole aria-hidden="true" className="text-[var(--accent)]" size={16} />
                  Built around your privacy
                </div>
                <p className="mt-2 text-xs leading-5 text-slate-500">A design commitment, not a current security claim</p>
              </div>
              <span className="rounded-md border border-amber-200/15 bg-amber-200/[0.06] px-2 py-1 text-[10px] font-medium tracking-wide text-amber-100/80">
                IN DEVELOPMENT
              </span>
            </div>
            <div className="my-6 h-px bg-white/[0.08]" />
            <div className="space-y-4">
              {["Client-side encryption", "Recovery-key design", "Encrypted backups"].map((item, index) => (
                <div key={item} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.045] text-xs text-slate-400">
                    0{index + 1}
                  </span>
                  <span className="flex-1 text-sm text-slate-300">{item}</span>
                  <span className="rounded-full bg-amber-200/[0.07] px-2 py-1 text-[10px] text-amber-100/70">Planned</span>
                </div>
              ))}
            </div>
            <div className="mt-6 rounded-xl border border-emerald-100/10 bg-emerald-100/[0.035] p-4">
              <p className="text-xs leading-5 text-slate-400">
                No vault credentials or example records are stored. Account authentication is separate from vault security, which remains unimplemented.
              </p>
            </div>
          </div>
          <div className="relative mt-4 flex items-center justify-between px-1 text-[11px] text-slate-600">
            <span>Designed for a single owner</span>
            <span>Security before convenience</span>
          </div>
        </div>
      </section>

      <section id="principles" className="border-t border-white/[0.08] py-12 sm:py-16">
        <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.18em] text-[var(--accent)]/80">FOUNDATION PRINCIPLES</p>
            <h2 className="mt-3 text-2xl font-medium tracking-[-0.04em] text-white sm:text-3xl">Security should feel clear.</h2>
          </div>
          <p className="max-w-md text-sm leading-6 text-slate-500">
            Each promise will be backed by implementation and verification before it is presented as a feature.
          </p>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {principles.map(({ number, icon: Icon, title, description }) => (
            <article key={number} className="rounded-xl border border-white/[0.08] bg-white/[0.018] p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <Icon aria-hidden="true" className="text-[var(--accent)]/80" size={19} strokeWidth={1.7} />
                <span className="font-mono text-xs text-slate-600">{number}</span>
              </div>
              <h3 className="mt-6 text-base font-medium text-slate-100">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="flex flex-col gap-2 border-t border-white/[0.08] py-5 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
        <span>SecureVault · One Vault. Every Password. Complete Control.</span>
        <span>Foundation build · no credentials collected</span>
      </footer>
    </main>
  );
}
