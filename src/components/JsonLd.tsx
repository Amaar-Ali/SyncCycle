import { useEffect, useMemo } from 'react';
import { SUPPORT_EMAIL } from '@/config/support';

type JsonLdProps = {
  data: Record<string, unknown> | Record<string, unknown>[];
};

/** Injects Schema.org JSON-LD for AI/search crawlers. */
export function JsonLd({ data }: JsonLdProps) {
  const serialized = useMemo(() => JSON.stringify(data), [data]);

  useEffect(() => {
    const id = 'synccycle-jsonld';
    document.getElementById(id)?.remove();

    const script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    script.text = serialized;
    document.head.appendChild(script);

    return () => {
      document.getElementById(id)?.remove();
    };
  }, [serialized]);

  return null;
}

export const SITE_URL = 'https://synccycle.app';

export const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'SyncCycle',
  url: SITE_URL,
  logo: `${SITE_URL}/pwa-512x512.png`,
  description:
    'SyncCycle is a private menstrual cycle and wellness tracker with optional partner care features.',
  email: SUPPORT_EMAIL,
  contactPoint: {
    '@type': 'ContactPoint',
    email: SUPPORT_EMAIL,
    contactType: 'customer support',
    availableLanguage: 'English',
  },
  sameAs: ['https://github.com/Amaar-Ali/SyncCycle'],
};

export const softwareApplicationSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'SyncCycle',
  applicationCategory: 'HealthApplication',
  operatingSystem: 'Web',
  url: SITE_URL,
  description:
    'A calm cycle companion for personal period tracking, symptom logging, predictions, relief ideas, and optional partner care chat.',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
    description: 'Free plan. No paid subscriptions currently.',
  },
  isAccessibleForFree: true,
};
