"use client";

import {
  Bell,
  ChevronDown,
  FileKey2,
  Fingerprint,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Search,
  Settings2,
  ShieldCheck,
  Smartphone,
  Star,
  WandSparkles,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { signOut } from "@/features/auth/actions";

export type DashboardHref =
  | "/dashboard"
  | "/dashboard/items"
  | "/dashboard/favorites"
  | "/dashboard/password-generator"
  | "/dashboard/security"
  | "/dashboard/devices"
  | "/dashboard/settings";

export type DashboardShellProps = Readonly<{
  children: ReactNode;
  pageTitle?: string;
  activeHref?: DashboardHref;
}>;

const navigationSections: ReadonlyArray<{
  title: string;
  items: ReadonlyArray<{ label: string; href: DashboardHref; icon: LucideIcon }>;
}> = [
  {
    title: "Workspace",
    items: [{ label: "Overview", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Vault",
    items: [
      { label: "All Items", href: "/dashboard/items", icon: FileKey2 },
      { label: "Favorites", href: "/dashboard/favorites", icon: Star },
    ],
  },
  {
    title: "Security & tools",
    items: [
      { label: "Password Generator", href: "/dashboard/password-generator", icon: WandSparkles },
      { label: "Security Center", href: "/dashboard/security", icon: ShieldCheck },
      { label: "Trusted Devices", href: "/dashboard/devices", icon: Smartphone },
      { label: "Settings", href: "/dashboard/settings", icon: Settings2 },
    ],
  },
];

function NavigationItems({ activeHref }: Readonly<{ activeHref: string }>) {
  return (
    <div className="space-y-6">
      {navigationSections.map((section) => (
        <section key={section.title} aria-label={section.title}>
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600">
            {section.title}
          </p>
          <div className="space-y-1">
            {section.items.map(({ label, href, icon: Icon }) => {
              const active = activeHref === href;
              return (
                <Link
                  key={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-10 items-center gap-3 rounded-xl border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200 ${
                    active
                      ? "border-emerald-200/[0.12] bg-emerald-200/[0.08] text-emerald-50 hover:bg-emerald-200/[0.12]"
                      : "border-transparent text-slate-400 hover:border-white/[0.06] hover:bg-white/[0.035] hover:text-slate-100"
                  }`}
                  href={href}
                >
                  <Icon
                    aria-hidden="true"
                    className={active ? "text-emerald-200" : "text-slate-500"}
                    size={17}
                    strokeWidth={1.8}
                  />
                  {label}
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

export function DashboardShell({
  children,
  pageTitle,
  activeHref,
}: DashboardShellProps) {
  const pathname = usePathname();
  const resolvedActiveHref = activeHref ?? (
    pathname.startsWith("/dashboard/items")
      ? "/dashboard/items"
      : pathname.startsWith("/dashboard/favorites")
        ? "/dashboard/favorites"
        : pathname.startsWith("/dashboard/password-generator")
          ? "/dashboard/password-generator"
          : pathname.startsWith("/dashboard/security")
            ? "/dashboard/security"
            : pathname.startsWith("/dashboard/devices")
              ? "/dashboard/devices"
              : pathname.startsWith("/dashboard/settings")
                ? "/dashboard/settings"
                : "/dashboard"
  );
  const resolvedPageTitle =
    pageTitle ??
    navigationSections
      .flatMap((section) => section.items)
      .find((item) => item.href === resolvedActiveHref)?.label ??
    "Overview";

  return (
    <div className="min-h-screen bg-[#090c10] text-slate-100 lg:grid lg:grid-cols-[250px_minmax(0,1fr)]">
      <a className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-emerald-200 focus:px-4 focus:py-2 focus:text-slate-950" href="#dashboard-main">
        Skip to content
      </a>

      <aside className="hidden border-r border-white/[0.07] bg-[#0c1015] lg:flex lg:min-h-screen lg:flex-col">
        <div className="flex h-[76px] items-center gap-3 border-b border-white/[0.07] px-6">
          <span className="flex size-9 items-center justify-center rounded-xl border border-emerald-200/[0.15] bg-emerald-200/[0.07] text-emerald-200">
            <Fingerprint aria-hidden="true" size={19} strokeWidth={1.8} />
          </span>
          <span className="text-[15px] font-semibold tracking-[-0.02em]">SecureVault</span>
        </div>
        <nav aria-label="Main navigation" className="flex-1 px-4 py-6">
          <NavigationItems activeHref={resolvedActiveHref} />
        </nav>
        <div className="m-4 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
            <LockKeyhole aria-hidden="true" className="text-amber-200/80" size={14} />
            Vault not configured
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-500">Your account is connected. Vault storage and encryption are not active.</p>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 border-b border-white/[0.07] bg-[#090c10]/90 backdrop-blur-xl">
          <div className="flex min-h-[72px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-9">
            <div className="flex min-w-0 items-center gap-3">
              <details className="group relative lg:hidden">
                <summary aria-label="Open navigation menu" className="flex size-10 cursor-pointer list-none items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.025] text-slate-300 transition hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200 [&::-webkit-details-marker]:hidden">
                  <LayoutDashboard aria-hidden="true" size={18} />
                </summary>
                <nav aria-label="Main navigation" className="absolute left-0 top-12 z-30 w-[min(19rem,calc(100vw-2rem))] rounded-2xl border border-white/[0.1] bg-[#11161d] p-3 shadow-2xl">
                  <div className="mb-3 flex items-center gap-2 border-b border-white/[0.07] px-2 pb-3 text-sm font-semibold text-slate-100">
                    <Fingerprint aria-hidden="true" className="text-emerald-200" size={17} /> SecureVault
                  </div>
                  <NavigationItems activeHref={resolvedActiveHref} />
                </nav>
              </details>
              <div className="min-w-0">
                <p className="truncate text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">Personal workspace</p>
                <h1 className="mt-0.5 truncate text-base font-semibold tracking-[-0.02em] text-white sm:text-lg">{resolvedPageTitle}</h1>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <label className="hidden h-10 w-52 items-center gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 text-slate-500 md:flex xl:w-64">
                <Search aria-hidden="true" size={16} />
                <input aria-label="Search vault items" className="min-w-0 flex-1 bg-transparent text-sm text-slate-300 outline-none placeholder:text-slate-600 focus-visible:ring-0" disabled placeholder="Search items…" type="search" />
                <kbd className="rounded border border-white/[0.08] px-1.5 py-0.5 text-[10px] text-slate-600">⌘ K</kbd>
              </label>
              <button aria-label="Notifications unavailable: no security events are connected" className="relative flex size-10 cursor-not-allowed items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.025] text-slate-500" disabled title="Notifications are not connected" type="button">
                <Bell aria-hidden="true" size={17} />
                <span className="absolute right-2 top-2 size-1.5 rounded-full bg-slate-600" aria-hidden="true" />
              </button>
              <details className="group relative">
                <summary aria-label="Open account menu" className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-2.5 text-sm text-slate-300 transition hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200 [&::-webkit-details-marker]:hidden">
                  <span className="flex size-6 items-center justify-center rounded-full bg-slate-700/70 text-[10px] font-semibold text-slate-200">SV</span>
                  <span className="hidden sm:inline">Account</span>
                  <ChevronDown aria-hidden="true" className="text-slate-500" size={14} />
                </summary>
                <div className="absolute right-0 top-12 z-30 w-52 rounded-2xl border border-white/[0.1] bg-[#11161d] p-2 shadow-2xl">
                  <p className="px-3 py-2 text-xs leading-5 text-slate-500">Supabase account session</p>
                  <form action={signOut}>
                    <button className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-slate-300 transition hover:bg-white/[0.06] hover:text-white" type="submit">
                      <LogOut aria-hidden="true" size={15} /> Sign out
                    </button>
                  </form>
                </div>
              </details>
            </div>
          </div>
          <div className="px-4 pb-3 md:hidden sm:px-6">
            <label className="flex h-10 items-center gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 text-slate-500">
              <Search aria-hidden="true" size={16} />
              <input aria-label="Search vault items" className="min-w-0 flex-1 bg-transparent text-sm text-slate-300 outline-none placeholder:text-slate-600 focus-visible:ring-0" disabled placeholder="Search unavailable until vault setup" type="search" />
            </label>
          </div>
        </header>

        <main id="dashboard-main" className="mx-auto w-full max-w-[1440px] px-4 py-7 sm:px-6 sm:py-9 lg:px-9 lg:py-10">
          {children}
        </main>

        <footer className="border-t border-white/[0.06] px-4 py-5 text-center text-[11px] text-slate-600 sm:px-6 lg:px-9">
          SecureVault account foundation · Vault data and encryption are not active
        </footer>
      </div>
    </div>
  );
}
