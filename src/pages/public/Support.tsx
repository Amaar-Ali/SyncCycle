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
      name: 'What kind of customer support does SyncCycle offer?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: `SyncCycle offers in-app live chat support for signed-in users (Support Team / Live Chat), email at ${SUPPORT_EMAIL}, and website FAQ pages. Partners can use Partner/Care chat features. There is no phone support line.`,
      },
    },
  ],
};

export default function Support() {
  return (
    <PublicPageLayout
      title="Customer support"
      lede="How to get help with SyncCycle — channels that actually exist today."
      jsonLd={[organizationSchema, softwareApplicationSchema, faqSchema]}
    >
      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Support channels
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>
            <strong>In-app Live Chat:</strong> Signed-in users can message the
            Support Team through the Live Chat widget inside the SyncCycle app.
            This is the primary customer support channel.
          </li>
          <li>
            <strong>Email:</strong>{' '}
            <a className="underline" href={SUPPORT_MAILTO}>
              {SUPPORT_EMAIL}
            </a>{' '}
            for account, privacy, or deletion requests when you prefer email.
          </li>
          <li>
            <strong>Partner / Care chat:</strong> If you use partner sharing, you
            can communicate care-related messages through the Partner/Care
            experience in the app (not a substitute for medical care).
          </li>
          <li>
            <strong>Help pages:</strong> Pricing, FAQ, Privacy, Terms, and
            Cancellation pages on this site answer common product questions in
            plain text.
          </li>
          <li>
            <strong>GitHub:</strong> Open-source / issue discussion may be available
            via the SyncCycle GitHub repository for technical reports.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          What support covers
        </h2>
        <p className="mt-2">
          Account access, syncing logs, partner linking, notifications, and
          general product usage. Support staff are not clinicians and cannot
          provide medical advice, diagnosis, or emergency care.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          What is not offered
        </h2>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          <li>No phone hotline</li>
          <li>No guaranteed 24/7 SLA</li>
          <li>No in-person support</li>
        </ul>
      </section>

      <section className="soft-card !rounded-3xl p-5">
        <h3 className="text-lg font-extrabold">How to contact us</h3>
        <ol className="mt-3 list-decimal space-y-2 pl-5">
          <li>Sign in to SyncCycle with Google.</li>
          <li>Open the Live Chat / support entry in the app.</li>
          <li>Send your question; the Support Team replies in-thread.</li>
          <li>
            Or email{' '}
            <a className="underline" href={SUPPORT_MAILTO}>
              {SUPPORT_EMAIL}
            </a>
            .
          </li>
        </ol>
        <p className="mt-3 text-[0.8125rem] text-muted-foreground">
          For privacy or account deletion requests, use Live Chat or email{' '}
          <a className="underline" href={SUPPORT_MAILTO}>
            {SUPPORT_EMAIL}
          </a>{' '}
          and state the request clearly so we can process it.
        </p>
      </section>

      <p className="text-[0.8125rem] text-muted-foreground">
        Canonical page: {SITE_URL}/support · {SUPPORT_EMAIL}
      </p>
    </PublicPageLayout>
  );
}
