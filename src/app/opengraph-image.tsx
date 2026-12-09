import { SITE } from '@/data/site';
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from '@/lib/og';

export const alt = `${SITE.name} | ${SITE.role}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOgImage({
    kicker: 'benjaminsz.com',
    title: SITE.name,
    subline: SITE.role,
  });
}
