import { checkBotId } from 'botid/server';

export function isGuardBypassAllowed(
  env: Record<string, string | undefined> = process.env
): boolean {
  if (env.CV_GUARD_BYPASS !== '1') {
    return false;
  }

  return !env.VERCEL && !env.VERCEL_ENV && !env.VERCEL_URL;
}

export async function isCvRequestAllowed(request: Request): Promise<boolean> {
  const secFetchSite = request.headers.get('sec-fetch-site');
  if (secFetchSite && secFetchSite !== 'same-origin') {
    return false;
  }

  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      if (host && originHost !== host) {
        return false;
      }
    } catch {
      return false;
    }
  }

  if (isGuardBypassAllowed()) {
    return true;
  }

  try {
    const verification = await checkBotId();
    return verification?.isBot === false;
  } catch {
    return false;
  }
}
