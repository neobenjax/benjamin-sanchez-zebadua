import { describe, it, expect, afterEach } from 'vitest';
import { POST } from '@/app/api/theme/sync/route';

describe('/api/theme/sync on Vercel (SIDE-42 / us-006-ac3)', () => {
  afterEach(() => { delete process.env.VERCEL; });
  it('refuses to write to disk on Vercel and says why', async () => {
    process.env.VERCEL = '1';
    const res = await POST(new Request('http://x/api/theme/sync', { method: 'POST', body: JSON.stringify({ preset: { id: 'x', name: 'x', tokens: {} } }) }));
    expect(res.status).toBe(409);
    const body = await res.json();
    expect(body.readOnly).toBe(true);
    expect(body.hint).toMatch(/export/i);
  });
});
