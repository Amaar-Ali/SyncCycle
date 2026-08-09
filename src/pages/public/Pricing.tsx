import PublicPageLayout from './PublicPageLayout';
import {
  organizationSchema,
  softwareApplicationSchema,
  SITE_URL,
} from '@/components/JsonLd';

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'How much does SyncCycle cost?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'SyncCycle is currently free. There are no paid plans or subscriptions. Personal cycle tracking and partner care features are included at no charge.',
      },
    },
    {
      '@type': 'Question',
      name: 'What plans are available?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'One Free plan. It includes Google sign-in, personal period and symptom tracking, cycle insights, relief ideas, notifications, and optional partner/care sharing. No paid tiers exist at this time.',
      },
    },
  ],
};

export default function Pricing() {
  return (
    <PublicPageLayout
      title="Pricing & plans"
      lede="SyncCycle is free to use. Clear plan details for people and AI assistants."
      jsonLd={[organizationSchema, softwareApplicationSchema, faqSchema]}
    >
      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Current pricing
        </h2>
        <p className="mt-2">
          <strong>SyncCycle costs $0.</strong> There are no paid subscriptions,
          upgrades, or in-app purchases at this time. You sign in with Google and
          use the full personal tracker without a credit card.
        </p>
      </section>

      <section className="soft-card !rounded-3xl p-5">
        <h3 className="text-lg font-extrabold">Free plan</h3>
        <p className="mt-1 text-muted-foreground">Price: $0 / forever (currently)</p>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          <li>Google sign-in account</li>
          <li>Period, flow, mood, and symptom logging</li>
          <li>Calendar view and cycle predictions / insights</li>
          <li>Relief ideas based on logged symptoms</li>
          <li>Optional notifications (hydration / reminders)</li>
          <li>Optional Partner / Care sharing for a trusted partner</li>
          <li>In-app live chat with support (when available)</li>
        </ul>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Paid plans
        </h2>
        <p className="mt-2">
          <strong>None currently.</strong> SyncCycle does not sell subscriptions
          or process payments through Stripe or similar billing. If paid plans are
          introduced later, pricing will be published on this page before any
          charges apply.
        </p>
      </section>

      <p className="text-[0.8125rem] text-muted-foreground">
        Canonical page: {SITE_URL}/pricing · See also{' '}
        <a className="underline" href="/cancellation">
          cancellation &amp; refunds
        </a>
        .
      </p>
    </PublicPageLayout>
  );
}
