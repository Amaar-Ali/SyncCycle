import { Link } from 'react-router-dom';
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '@/config/support';

/**
 * Subtle legal footer — desktop/laptop only (md+).
 * Never shown in mobile app chrome / bottom-nav experience.
 */
const Footer = () => {
  const year = new Date().getFullYear();

  const links = [
    { to: '/privacy', label: 'Privacy' },
    { to: '/terms', label: 'Terms' },
    { to: '/cancellation', label: 'Cancellation & Refunds' },
    { to: '/support', label: 'Support' },
    { to: '/pricing', label: 'Pricing' },
    { to: '/faq', label: 'FAQ' },
  ] as const;

  return (
    <footer className="mt-auto hidden border-t border-hairline/70 bg-background/60 md:block">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-6 py-5">
        <nav
          aria-label="Legal and product information"
          className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.6875rem] font-medium text-muted-foreground"
        >
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="transition-colors hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
          <a
            href={SUPPORT_MAILTO}
            className="transition-colors hover:text-foreground"
          >
            {SUPPORT_EMAIL}
          </a>
        </nav>
        <p className="max-w-3xl text-[0.625rem] leading-relaxed text-muted-foreground/80">
          Disclaimer: SyncCycle is a wellness tracking tool, not a medical device.
          Content is for general information only and is not medical advice, diagnosis,
          or treatment. Always consult a qualified healthcare professional for
          health concerns. © {year} SyncCycle.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
