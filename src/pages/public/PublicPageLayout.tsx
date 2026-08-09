import { Link } from 'react-router-dom';
import Footer from '@/components/Footer';
import { JsonLd, organizationSchema, softwareApplicationSchema } from '@/components/JsonLd';
import { SyncCycleLogo } from '@/components/SyncCycleLogo';
import type { ReactNode } from 'react';

type PublicPageLayoutProps = {
  title: string;
  lede: string;
  children: ReactNode;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
};

const NAV = [
  { to: '/pricing', label: 'Pricing' },
  { to: '/support', label: 'Support' },
  { to: '/faq', label: 'FAQ' },
  { to: '/cancellation', label: 'Cancel / Refund' },
  { to: '/privacy', label: 'Privacy' },
  { to: '/terms', label: 'Terms' },
] as const;

export default function PublicPageLayout({
  title,
  lede,
  children,
  jsonLd,
}: PublicPageLayoutProps) {
  const schema = jsonLd ?? [organizationSchema, softwareApplicationSchema];

  return (
    <div className="relative flex min-h-dvh flex-col">
      <JsonLd data={schema} />
      <div className="hero-wash absolute inset-0" />
      <div className="pointer-events-none absolute -left-20 top-10 h-64 w-64 rounded-full bg-primary/15 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-40 h-72 w-72 rounded-full bg-lavender/20 blur-3xl" />

      <header className="relative z-10 border-b border-hairline/60 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-4">
          <Link to="/" className="flex items-center gap-2">
            <SyncCycleLogo size={36} className="shadow-card" />
            <span className="text-lg font-extrabold tracking-tight">SyncCycle</span>
          </Link>
          <Link
            to="/"
            className="text-[0.8125rem] font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            Open app
          </Link>
        </div>
        <nav
          aria-label="Information pages"
          className="mx-auto flex max-w-3xl gap-3 overflow-x-auto px-5 pb-3 text-[0.75rem] font-semibold text-muted-foreground"
        >
          {NAV.map((item) => (
            <Link key={item.to} to={item.to} className="whitespace-nowrap hover:text-foreground">
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-3xl flex-1 px-5 py-10">
        <h1 className="display text-3xl text-foreground sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-[0.9375rem] font-medium text-foreground/70">{lede}</p>
        <article className="prose-public mt-8 space-y-6 text-[0.9375rem] leading-relaxed text-foreground/85">
          {children}
        </article>
      </main>

      <div className="relative z-10">
        <Footer />
      </div>
    </div>
  );
}
