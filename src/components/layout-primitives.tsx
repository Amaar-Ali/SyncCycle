import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        /* pb clears mobile bottom nav + chat FAB; safe-area for notched devices */
        'mx-auto w-full min-w-0 max-w-lg overflow-x-clip px-4 pt-4 pb-[max(9.5rem,calc(env(safe-area-inset-bottom,0px)+7.75rem))] md:max-w-xl md:px-6 md:pb-28 md:pt-8',
        className,
      )}
    >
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
    <header className="rise mb-6 flex items-start justify-between gap-4">
      <div className="min-w-0">
        {eyebrow ? <p className="eyebrow mb-2 text-primary">{eyebrow}</p> : null}
        <h1 className="display text-[1.85rem] md:text-[2.25rem]">{title}</h1>
        {lede ? (
          <p className="mt-2 max-w-md text-[0.875rem] leading-relaxed text-muted-foreground">
            {lede}
          </p>
        ) : null}
      </div>
      {aside ? <div className="shrink-0">{aside}</div> : null}
    </header>
  );
}

export function Rule({ className }: { className?: string }) {
  return <hr className={cn('border-0 border-t border-hairline', className)} />;
}

export function SectionLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4">
      <span className="text-[0.9375rem] font-bold tracking-tight">{children}</span>
      {right ? <span className="text-[0.75rem] font-medium text-muted-foreground">{right}</span> : null}
    </div>
  );
}

export function SoftCard({
  children,
  className,
  wash,
}: {
  children: ReactNode;
  className?: string;
  wash?: boolean;
}) {
  return (
    <div
      className={cn(
        'soft-card overflow-hidden p-5',
        wash && 'hero-wash border-transparent shadow-card',
        className,
      )}
    >
      {children}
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
    <div className="soft-card min-w-0 p-4">
      <p className="display text-[2rem] text-foreground">
        {value}
        {unit ? (
          <span className="ml-1 align-baseline text-[0.8rem] font-semibold text-muted-foreground">
            {unit}
          </span>
        ) : null}
      </p>
      <p className="mt-1.5 text-[0.75rem] font-medium text-muted-foreground">{label}</p>
    </div>
  );
}

export function QuietStat({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div className="soft-card p-4">
      <p className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="display mt-2 text-[1.75rem]">{value}</p>
      {note ? <p className="mt-1 text-[0.75rem] text-muted-foreground">{note}</p> : null}
    </div>
  );
}

export function PillButton({
  children,
  onClick,
  className,
  type = 'button',
  disabled,
  variant = 'coral',
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
  variant?: 'coral' | 'dark' | 'ghost';
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'quiet-ring inline-flex h-12 shrink-0 items-center justify-center rounded-full px-6 text-[0.875rem] font-semibold transition-all duration-300 active:scale-[0.98] disabled:opacity-50',
        variant === 'coral' && 'btn-coral',
        variant === 'dark' &&
          'bg-charcoal text-primary-foreground shadow-float hover:brightness-110',
        variant === 'ghost' &&
          'border border-border bg-card text-foreground hover:bg-surface',
        className,
      )}
    >
      {children}
    </button>
  );
}
