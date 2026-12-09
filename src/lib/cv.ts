export type CvStatus = 'todo' | 'ready';

export interface CvConfig {
  href: string;
  status: CvStatus;
}

const MAX_HREF_LENGTH = 256;
const SAFE_PUBLIC_PATH =
  /^\/(?:[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*\/)*[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*\.[A-Za-z0-9]{1,8}$/;

/**
 * Resolves a CV config to a same-origin file path under public/, ASCII letters,
 * digits, '-', '_' and '.' only, so no scheme, host, encoding or traversal can
 * get through, or null when the CV is not ready or the path fails validation.
 */
export function resolveCvLink(cv: CvConfig): string | null {
  if (!cv || cv.status !== 'ready' || typeof cv.href !== 'string') {
    return null;
  }

  const { href } = cv;
  if (href.length > MAX_HREF_LENGTH || !SAFE_PUBLIC_PATH.test(href)) {
    return null;
  }

  return href;
}
