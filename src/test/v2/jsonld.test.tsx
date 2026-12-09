import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import PersonJsonLd, { buildPersonJsonLd, serializeJsonLd } from '@/components/v2/PersonJsonLd';
import { SITE } from '@/data/site';
import { SITE_URL } from '@/lib/seo';

describe('Person JSON-LD on home page (SIDE-62 / FR-002)', () => {
  it('builds the exact Person schema object with only approved SITE fields', () => {
    const person = buildPersonJsonLd();
    expect(person).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: SITE.name,
      url: SITE_URL,
      jobTitle: SITE.role,
      sameAs: [SITE.linkedin, SITE.github],
    });

    expect(person).not.toHaveProperty('email');
    expect(person).not.toHaveProperty('address');
    expect(person).not.toHaveProperty('worksFor');
    expect(person).not.toHaveProperty('image');
  });

  it('escapes < as \\u003c when serializing JSON-LD', () => {
    const serialized = serializeJsonLd({ name: '</script><script>alert(1)</script>' });
    expect(serialized).not.toContain('<');
    expect(serialized).toContain('\\u003c');
  });

  it('renders a single application/ld+json script tag with the Person object', () => {
    const { container } = render(<PersonJsonLd />);
    const scripts = container.querySelectorAll('script[type="application/ld+json"]');
    expect(scripts).toHaveLength(1);

    const raw = scripts[0].innerHTML;
    expect(raw).not.toContain('<');
    const parsed = JSON.parse(raw);
    expect(parsed).toEqual(buildPersonJsonLd());
  });

  it('is included only on src/app/page.tsx and not on subpages', () => {
    const homeSrc = fs.readFileSync(path.join(process.cwd(), 'src/app/page.tsx'), 'utf8');
    expect(homeSrc).toContain('PersonJsonLd');

    for (const rel of [
      'src/app/projects/page.tsx',
      'src/app/articles/page.tsx',
      'src/app/experience/page.tsx',
      'src/app/about/page.tsx',
    ]) {
      const subSrc = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
      expect(subSrc, `${rel} should not render PersonJsonLd`).not.toContain('PersonJsonLd');
    }
  });
});
