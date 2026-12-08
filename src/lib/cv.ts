export type CvStatus = 'todo' | 'ready';

export interface CvConfig {
  href: string;
  status: CvStatus;
}

const UNSAFE_CHARS = /[\s\x00-\x1f\x7f\\?#]/;
const EXTENSION_RE = /^.+\.[A-Za-z0-9]{1,8}$/;
const MAX_DECODE_PASSES = 5;

function hasSafePrefix(value: string): boolean {
  return value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\');
}

/**
 * Resolves a CV config to a safe same-origin path under `public/`, or `null`
 * when the CV is not ready or the path fails validation.
 */
export function resolveCvLink(cv: CvConfig): string | null {
  if (!cv || cv.status !== 'ready' || typeof cv.href !== 'string') {
    return null;
  }

  const { href } = cv;
  if (!hasSafePrefix(href) || UNSAFE_CHARS.test(href)) {
    return null;
  }

  let decoded = href;
  for (let i = 0; i < MAX_DECODE_PASSES; i += 1) {
    let next: string;
    try {
      next = decodeURIComponent(decoded);
    } catch {
      return null;
    }
    if (next === decoded) {
      break;
    }
    decoded = next;
  }

  if (!hasSafePrefix(decoded) || UNSAFE_CHARS.test(decoded)) {
    return null;
  }

  const segments = decoded.slice(1).split('/');
  if (segments.some((seg) => seg === '' || seg === '.' || seg === '..')) {
    return null;
  }

  const lastSegment = segments[segments.length - 1];
  if (!EXTENSION_RE.test(lastSegment)) {
    return null;
  }

  return href;
}
