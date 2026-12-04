import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function PageIntro({
  title,
  description,
}: Readonly<{ title: string; description: string }>) {
  return (
    <header className="max-w-3xl">
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-200/75">
        SecureVault workspace
      </p>
      <h2 className="mt-2 text-2xl font-semibold tracking-[-0.045em] text-white sm:text-3xl">
        {title}
      </h2>
      <p className="mt-3 text-sm leading-6 text-slate-400 sm:text-base sm:leading-7">
        {description}
      </p>
    </header>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  children,
}: Readonly<{
  icon: LucideIcon;
  title: string;
  description: string;
  children?: ReactNode;
}>) {
  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#10151b] p-5 sm:p-8">
      <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.1] bg-white/[0.012] px-5 py-8 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.03] text-emerald-200/80">
          <Icon aria-hidden="true" size={21} strokeWidth={1.7} />
        </span>
        <h3 className="mt-4 text-base font-semibold text-slate-200">{title}</h3>
        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">{description}</p>
        {children ? <div className="mt-5">{children}</div> : null}
      </div>
    </section>
  );
}

const readinessStyles = {
  implemented: "border-emerald-200/15 bg-emerald-200/[0.06] text-emerald-100/90",
  pending: "border-amber-200/15 bg-amber-200/[0.05] text-amber-100/85",
  blocked: "border-rose-200/15 bg-rose-200/[0.05] text-rose-100/85",
  unverified: "border-slate-300/10 bg-slate-200/[0.04] text-slate-300/80",
} as const;

export type ReadinessStatus = keyof typeof readinessStyles;

export function ReadinessBadge({ status }: Readonly<{ status: ReadinessStatus }>) {
  const label = status.charAt(0).toUpperCase() + status.slice(1);
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] ${readinessStyles[status]}`}>
      {label}
    </span>
  );
}
