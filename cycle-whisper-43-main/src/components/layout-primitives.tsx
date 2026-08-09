import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto w-full max-w-5xl px-5 pb-28 pt-10 md:px-8 md:pb-24 md:pt-16", className)}>
      {children}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  lede,
  aside,
}: {
  eyebrow?: string;
  title: string;
  lede?: string;
  aside?: ReactNode;
}) {
  return (
    <header className="rise grid gap-6 pb-10 md:grid-cols-[1fr_auto] md:items-end md:pb-14">
      <div className="min-w-0">
        {eyebrow ? <p className="eyebrow mb-4">{eyebrow}</p> : null}
        <h1 className="display text-[2.25rem] leading-[1.02] md:text-[3.25rem]">{title}</h1>
        {lede ? (
          <p className="mt-4 max-w-xl text-[0.9375rem] leading-relaxed text-muted-foreground">
            {lede}
          </p>
        ) : null}
      </div>
      {aside ? <div className="shrink-0">{aside}</div> : null}
    </header>
  );
}

export function Rule({ className }: { className?: string }) {
  return <hr className={cn("border-0 border-t border-hairline", className)} />;
}

export function SectionLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-6 flex items-baseline justify-between gap-4 border-t border-hairline pt-4">
      <span className="eyebrow">{children}</span>
      {right ? <span className="text-[0.75rem] text-muted-foreground">{right}</span> : null}
    </div>
  );
}

export function Stat({
  value,
  unit,
  label,
}: {
  value: ReactNode;
  unit?: string;
  label: string;
}) {
  return (
    <div className="min-w-0">
      <p className="display text-[2.5rem] leading-none md:text-[3rem]">
        {value}
        {unit ? (
          <span className="ml-1.5 align-baseline text-[0.9rem] font-sans font-medium tracking-normal text-muted-foreground">
            {unit}
          </span>
        ) : null}
      </p>
      <p className="mt-3 text-[0.8125rem] text-muted-foreground">{label}</p>
    </div>
  );
}
