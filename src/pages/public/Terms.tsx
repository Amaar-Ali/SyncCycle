import PublicPageLayout from './PublicPageLayout';
import { organizationSchema, SITE_URL } from '@/components/JsonLd';
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '@/config/support';

export default function Terms() {
  return (
    <PublicPageLayout
      title="Terms of Use"
      lede="Rules for using SyncCycle’s free wellness tracking service."
      jsonLd={organizationSchema}
    >
      <p>
        <strong>Last updated:</strong> August 9, 2026
      </p>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Acceptance
        </h2>
        <p className="mt-2">
          By signing in to SyncCycle you agree to these Terms and the Privacy
          Policy. If you do not agree, do not use the service.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          The service
        </h2>
        <p className="mt-2">
          SyncCycle is a consumer wellness web app for menstrual cycle tracking,
          insights, relief ideas, and optional partner care tools. It is provided
          “as is” and may change or become unavailable.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Not medical advice
        </h2>
        <p className="mt-2">
          SyncCycle is <strong>not a medical device</strong> and does not provide
          medical advice, diagnosis, or treatment. Predictions and relief ideas
          are informational only. Always seek professional care for health
          concerns. Call local emergency services for emergencies.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Accounts
        </h2>
        <p className="mt-2">
          You must use a valid Google account and keep access secure. You are
          responsible for activity under your account and for content you log or
          send in chat.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Acceptable use
        </h2>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          <li>No abuse, harassment, or illegal content in chat</li>
          <li>No attempts to break security or access others’ data</li>
          <li>No scraping or overloading the service</li>
        </ul>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Fees
        </h2>
        <p className="mt-2">
          The service is currently free. See{' '}
          <a className="underline" href="/pricing">
            Pricing
          </a>{' '}
          and{' '}
          <a className="underline" href="/cancellation">
            Cancellation &amp; Refunds
          </a>
          .
        </p>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Liability
        </h2>
        <p className="mt-2">
          To the fullest extent permitted by law, SyncCycle and its operators are
          not liable for indirect, incidental, or consequential damages, or for
          decisions you make based on app content. Total liability for claims
          relating to the free service is limited to the amount you paid us in
          the prior 12 months (currently $0).
        </p>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Contact
        </h2>
        <p className="mt-2">
          Questions about these Terms: {SITE_URL}/support, in-app Live Chat, or{' '}
          <a className="underline" href={SUPPORT_MAILTO}>
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </section>
    </PublicPageLayout>
  );
}
