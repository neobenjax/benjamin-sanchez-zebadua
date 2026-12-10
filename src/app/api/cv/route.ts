import { CV_DOWNLOAD_NAME } from '@/lib/cv';
import { isCvRequestAllowed } from '@/lib/cvGuard';
import { readCvFile } from '@/lib/cvServer';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
} as const;

export async function POST(request: Request): Promise<Response> {
  const allowed = await isCvRequestAllowed(request);
  if (!allowed) {
    return new Response(JSON.stringify({ error: 'Forbidden' }), {
      status: 403,
      headers: {
        'Content-Type': 'application/json',
        ...NO_STORE_HEADERS,
      },
    });
  }

  let bytes: Buffer;
  try {
    bytes = await readCvFile();
  } catch {
    console.error('CV file unavailable');
    return new Response(JSON.stringify({ error: 'Unavailable' }), {
      status: 503,
      headers: {
        'Content-Type': 'application/json',
        ...NO_STORE_HEADERS,
      },
    });
  }

  return new Response(new Uint8Array(bytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${CV_DOWNLOAD_NAME}"`,
      'Content-Length': String(bytes.byteLength),
      'X-Content-Type-Options': 'nosniff',
      ...NO_STORE_HEADERS,
    },
  });
}

function notFoundResponse(): Response {
  return new Response(null, {
    status: 404,
    headers: {
      ...NO_STORE_HEADERS,
    },
  });
}

export async function GET(): Promise<Response> {
  return notFoundResponse();
}

export async function HEAD(): Promise<Response> {
  return notFoundResponse();
}
