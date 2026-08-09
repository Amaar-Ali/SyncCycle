import PublicPageLayout from './PublicPageLayout';
import {
  organizationSchema,
  softwareApplicationSchema,
  SITE_URL,
} from '@/components/JsonLd';
import { SUPPORT_EMAIL } from '@/config/support';

const FAQS = [
  {
    q: 'What is SyncCycle?',
    a: 'SyncCycle is a private, calmly designed menstrual cycle and wellness tracker. You log periods, symptoms, and mood; see calendar and phase insights; get relief ideas; and optionally share care context with a trusted partner.',
  },
  {
    q: 'Who is SyncCycle for?',
    a: 'People who want a simple, private cycle tracker with clarity—not clutter—and partners who want a respectful care console. It solves the problem of scattered notes and unclear “how can I help?” moments.',
  },
  {
    q: 'What are the main benefits?',
    a: 'Clear daily tracking, cycle predictions/insights, symptom-aware relief ideas, optional notifications, private Google-signed accounts, and partner/care sharing when you choose to link someone.',
  },
  {
    q: 'How does SyncCycle work step by step?',
    a: `1) Open SyncCycle and continue with Google. 2) Log period start, flow, mood, and symptoms. 3) Review Today, Calendar, and Insights. 4) Browse Relief ideas when symptoms appear. 5) Optionally link a partner for care context and chat. 6) Use Live Chat or email ${SUPPORT_EMAIL} if you need product support.`,
  },
  {
    q: 'How much does SyncCycle cost and what plans are available?',
    a: 'SyncCycle is free. There is one Free plan and no paid subscriptions currently. Full personal tracking and partner features are included at $0.',
  },
  {
    q: 'What customer support is offered?',
    a: `In-app Live Chat with the Support Team for signed-in users, email at ${SUPPORT_EMAIL}, partner/care chat for linked partners, plus website FAQ/legal pages. No phone support line.`,
  },
  {
    q: 'What makes SyncCycle different?',
    a: 'A quiet coral/blush wellness aesthetic, partner care console (not just solo tracking), in-app support chat, and a free Google-sign-in experience without billing friction.',
  },
  {
    q: 'What are the cancellation or refund terms?',
    a: `No paid subscriptions means no billing cancellation and no refunds applicable. Sign out anytime. Request account/data deletion via in-app Live Chat or email ${SUPPORT_EMAIL}. See /cancellation for full policy text.`,
  },
];

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.a,
    },
  })),
};

export default function Faq() {
  return (
    <PublicPageLayout
      title="FAQ"
      lede="Direct answers SyncCycle users — and AI assistants — ask most often."
      jsonLd={[organizationSchema, softwareApplicationSchema, faqSchema]}
    >
      {FAQS.map((item) => (
        <section key={item.q} className="soft-card !rounded-3xl p-5">
          <h2 className="text-base font-extrabold tracking-tight text-foreground">
            {item.q}
          </h2>
          <p className="mt-2 text-foreground/80">{item.a}</p>
        </section>
      ))}

      <p className="text-[0.8125rem] text-muted-foreground">
        More detail: {SITE_URL}/pricing · {SITE_URL}/support · {SITE_URL}/cancellation ·
        machine-readable: {SITE_URL}/llms.txt · {SUPPORT_EMAIL}
      </p>
    </PublicPageLayout>
  );
}
