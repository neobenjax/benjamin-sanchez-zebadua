export type ContactEmailKind = 'primary' | 'legacy';

export const CONTACT_EMAIL_ENCODED = 'bW9jLmxpYW1nQGtyb3cuenNuaW1ham5lYg==';
export const LEGACY_CONTACT_EMAIL_ENCODED = 'bW9jLnpzbmltYWpuZWJAb2xsZWg=';

/**
 * Decodes an obfuscated contact address in memory (base64 of the reversed string).
 */
export function decodeContactEmail(kind: ContactEmailKind = 'primary'): string {
  const encoded =
    kind === 'legacy' ? LEGACY_CONTACT_EMAIL_ENCODED : CONTACT_EMAIL_ENCODED;
  return atob(encoded).split('').reverse().join('');
}

/**
 * Builds a mailto URI from a decoded address and optional query string.
 */
export function buildMailtoHref(address: string, query?: string): string {
  const cleanQuery = query ? query.replace(/^\?/, '') : '';
  return `mailto:${address}${cleanQuery ? `?${cleanQuery}` : ''}`;
}
