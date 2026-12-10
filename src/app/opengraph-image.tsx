import { SITE } from '@/data/site';
import { OG_CONTENT_TYPE, OG_SIZE, renderHomeOgImage } from '@/lib/og';

export const alt = SITE.headline;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderHomeOgImage();
}
