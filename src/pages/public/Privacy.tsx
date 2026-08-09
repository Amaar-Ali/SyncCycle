import PublicPageLayout from './PublicPageLayout';
import { organizationSchema, SITE_URL } from '@/components/JsonLd';
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '@/config/support';

export default function Privacy() {
  return (
    <PublicPageLayout
      title="Privacy Policy"
      lede="How SyncCycle handles personal and health-related tracking data."
      jsonLd={organizationSchema}
    >
      <p>
        <strong>Last updated:</strong> August 9, 2026
      </p>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Overview
        </h2>
        <p className="mt-2">
          SyncCycle (“we”, “our”) provides a web progressive app for menstrual
          cycle tracking and optional partner care. This policy explains what we
          collect, why, and your choices. SyncCycle is not a medical service.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Data we collect
        </h2>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          <li>
            <strong>Account:</strong> Google authentication identifiers, display
            name, email, and profile photo if provided by Google.
          </li>
          <li>
            <strong>Health/wellness logs:</strong> period dates, flow, symptoms,
            mood, notes, and related cycle data you enter.
          </li>
          <li>
            <strong>Partner / chat:</strong> messages and care-related content you
            send through Live Chat or partner features.
          </li>
          <li>
            <strong>Technical:</strong> basic app usage needed to run Firebase
            auth, database sync, notifications (if enabled), and security.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          How we use data
        </h2>
        <p className="mt-2">
          To provide tracking, predictions, relief suggestions, partner sharing
          you enable, notifications you opt into, customer support, and to keep
          the service secure. We do not sell your personal health logs as a
          product.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Processors
        </h2>
        <p className="mt-2">
          Infrastructure may include Google Firebase (Authentication, Firestore,
          Realtime Database, Cloud Messaging) and hosting providers used to serve
          the app. Their processing is limited to operating SyncCycle.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Sharing
        </h2>
        <p className="mt-2">
          Partner features only share what you choose to enable with a linked
          partner. Support staff may see chat content you send to Support. We may
          disclose data if required by law or to prevent abuse/security issues.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Retention & deletion
        </h2>
        <p className="mt-2">
          Data remains while your account is active. Request deletion via in-app
          Live Chat or email{' '}
          <a className="underline" href={SUPPORT_MAILTO}>
            {SUPPORT_EMAIL}
          </a>
          . See the{' '}
          <a className="underline" href="/cancellation">
            Cancellation &amp; Refunds
          </a>{' '}
          page for the account closure path.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Children
        </h2>
        <p className="mt-2">
          SyncCycle is not directed at children under 13 (or the age required by
          your jurisdiction). Do not use the service if you do not meet the
          applicable age requirement.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          Contact
        </h2>
        <p className="mt-2">
          Privacy questions: use in-app Live Chat and mark the message as a
          privacy request, or email{' '}
          <a className="underline" href={SUPPORT_MAILTO}>
            {SUPPORT_EMAIL}
          </a>
          . More: {SITE_URL}/support
        </p>
      </section>
    </PublicPageLayout>
  );
}
