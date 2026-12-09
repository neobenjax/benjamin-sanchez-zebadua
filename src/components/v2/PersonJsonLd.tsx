import { SITE } from '@/data/site';
import { SITE_URL } from '@/lib/seo';

export interface PersonJsonLdData {
  '@context': 'https://schema.org';
  '@type': 'Person';
  name: string;
  url: string;
  jobTitle: string;
  sameAs: string[];
}

export function buildPersonJsonLd(): PersonJsonLdData {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: SITE.name,
    url: SITE_URL,
    jobTitle: SITE.role,
    sameAs: [SITE.linkedin, SITE.github],
  };
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export default function PersonJsonLd() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(buildPersonJsonLd()) }}
    />
  );
}
