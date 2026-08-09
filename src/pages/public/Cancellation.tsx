import PublicPageLayout from './PublicPageLayout';
import {
  organizationSchema,
  softwareApplicationSchema,
  SITE_URL,
} from '@/components/JsonLd';
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '@/config/support';

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'What are SyncCycle cancellation or refund terms?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: `SyncCycle is free with no paid subscriptions, so there are no subscription charges to cancel and no refunds applicable. You may stop using the service anytime by signing out. To request account and data deletion, contact Support via in-app Live Chat or email ${SUPPORT_EMAIL}.`,
      },
    },
  ],
};

export default function Cancellation() {
  return (
    <PublicPageLayout
      title="Cancellation & refunds"
      lede="Plain-language policy for stopping use, account closure, and refunds."
      jsonLd={[organizationSchema, softwareApplicationSchema, faqSchema]}
    >
      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Subscriptions and charges
        </h2>
        <p className="mt-2">
          SyncCycle currently has <strong>no paid plans and no recurring
          charges</strong>. Because we do not bill you, there is nothing to
          “cancel” in a billing sense and <strong>refunds are not applicable</strong>.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Stopping use
        </h2>
        <p className="mt-2">
          You may stop using SyncCycle at any time by signing out from Profile
          (or the desktop header). No cancellation fee applies.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Account deletion
        </h2>
        <p className="mt-2">
          To request deletion of your account and associated app data (cycle
          logs, profile fields, chat messages tied to your account), contact
          Support through <strong>in-app Live Chat</strong> or email{' '}
          <a className="underline" href={SUPPORT_MAILTO}>
            {SUPPORT_EMAIL}
          </a>{' '}
          and ask for account deletion. We will process reasonable deletion
          requests and remove or anonymize personal data we control, except where
          retention is required for security, abuse prevention, or law.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Data retention
        </h2>
        <p className="mt-2">
          While your account remains active, cycle entries and related data stay
          in your account so the app can sync across sessions. After a verified
          deletion request, personal data is removed from active systems within a
          reasonable period. Backup copies may persist briefly before expiry.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Future paid features
        </h2>
        <p className="mt-2">
          If SyncCycle later introduces paid subscriptions, cancellation and
          refund terms for those charges will be published on this page before
          billing begins. Until then, this free-service policy applies.
        </p>
      </section>

      <p className="text-[0.8125rem] text-muted-foreground">
        Canonical page: {SITE_URL}/cancellation · Related:{' '}
        <a className="underline" href="/privacy">
          Privacy
        </a>
        ,{' '}
        <a className="underline" href="/terms">
          Terms
        </a>
        .
      </p>
    </PublicPageLayout>
  );
}
