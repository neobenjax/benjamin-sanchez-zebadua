/**
 * Returns the internal route for a site-hosted article.
 * Safe for both server and client components (no Node.js imports).
 */
export function articleHref(slug: string): string {
  return `/articles/${slug}`;
}
