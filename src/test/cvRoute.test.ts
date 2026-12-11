import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CV_DOWNLOAD_NAME } from '@/lib/cv';

const mockIsCvRequestAllowed = vi.fn();

vi.mock('@/lib/cvGuard', () => ({
  isCvRequestAllowed: (...args: unknown[]) => mockIsCvRequestAllowed(...args),
}));

import { POST, GET, HEAD } from '@/app/api/cv/route';

const root = path.resolve(import.meta.dirname, '../..');
const privatePdfPath = path.join(root, 'private/cv/benjamin-cv.pdf');

describe('/api/cv route handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('POST returns 200 with PDF bytes and strict headers when allowed', async () => {
    mockIsCvRequestAllowed.mockResolvedValueOnce(true);

    const req = new Request('http://localhost/api/cv', { method: 'POST' });
    const res = await POST(req);

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/pdf');
    expect(res.headers.get('content-disposition')).toBe(
      `attachment; filename="${CV_DOWNLOAD_NAME}"`
    );
    expect(res.headers.get('cache-control')).toBe('private, no-store, max-age=0');
    expect(res.headers.get('x-robots-tag')).toBe('noindex, nofollow');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');

    const body = Buffer.from(await res.arrayBuffer());
    const expected = fs.readFileSync(privatePdfPath);
    expect(res.headers.get('content-length')).toBe(String(expected.byteLength));
    expect(body.subarray(0, 4).toString('latin1')).toBe('%PDF');
    expect(body.equals(expected)).toBe(true);
  });

  it('POST returns 403 JSON with no PDF bytes when denied', async () => {
    mockIsCvRequestAllowed.mockResolvedValueOnce(false);

    const req = new Request('http://localhost/api/cv', { method: 'POST' });
    const res = await POST(req);

    expect(res.status).toBe(403);
    expect(res.headers.get('content-type')).toContain('application/json');
    expect(res.headers.get('cache-control')).toBe('private, no-store, max-age=0');
    expect(res.headers.get('x-robots-tag')).toBe('noindex, nofollow');

    const text = await res.text();
    expect(text).not.toContain('%PDF');
    expect(JSON.parse(text)).toEqual({ error: 'Forbidden' });
  });

  it('GET and HEAD return 404 with no-store and X-Robots-Tag', async () => {
    const getRes = await GET();
    expect(getRes.status).toBe(404);
    expect(getRes.headers.get('cache-control')).toBe('private, no-store, max-age=0');
    expect(getRes.headers.get('x-robots-tag')).toBe('noindex, nofollow');

    const headRes = await HEAD();
    expect(headRes.status).toBe(404);
    expect(headRes.headers.get('cache-control')).toBe('private, no-store, max-age=0');
    expect(headRes.headers.get('x-robots-tag')).toBe('noindex, nofollow');
  });
});
