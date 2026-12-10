import { describe, it, expect } from 'vitest';
import {
  CONTACT_EMAIL_ENCODED,
  LEGACY_CONTACT_EMAIL_ENCODED,
  buildMailtoHref,
  decodeContactEmail,
} from '@/lib/contactEmail';

const EMAIL_SHAPE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

describe('contactEmail', () => {
  it('stores encoded constants without plain email markers', () => {
    expect(CONTACT_EMAIL_ENCODED).not.toContain('@');
    expect(LEGACY_CONTACT_EMAIL_ENCODED).not.toContain('@');
  });

  it('decodes both primary and legacy addresses to valid email shapes', () => {
    const primary = decodeContactEmail('primary');
    const defaultVal = decodeContactEmail();
    const legacy = decodeContactEmail('legacy');

    expect(defaultVal).toBe(primary);
    expect(primary).toMatch(EMAIL_SHAPE);
    expect(legacy).toMatch(EMAIL_SHAPE);
    expect(primary).not.toBe(legacy);
  });

  it('builds mailto hrefs with and without query strings', () => {
    expect(buildMailtoHref('user@example.com')).toBe('mailto:user@example.com');
    expect(buildMailtoHref('user@example.com', 'subject=Hello&body=World')).toBe(
      'mailto:user@example.com?subject=Hello&body=World',
    );
    expect(buildMailtoHref('', 'subject=Hello')).toBe('mailto:?subject=Hello');
  });
});
