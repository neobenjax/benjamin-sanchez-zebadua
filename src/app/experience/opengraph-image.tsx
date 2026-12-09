import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from '@/lib/og';
import { SECTION_SEO } from '@/lib/seo';

const entry = SECTION_SEO['/experience'];

export const alt = entry.title;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOgImage({
    kicker: 'benjaminsz.com',
    title: entry.heading,
    subline: entry.description,
  });
}
