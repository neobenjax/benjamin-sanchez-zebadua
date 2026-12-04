import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect, beforeAll, beforeEach, afterAll, afterEach, vi } from 'vitest';

const repoRoot = process.cwd();

describe('/api/theme/sync on Vercel (SIDE-42 / us-006-ac3)', () => {
  let tempDir: string;
  let POST: typeof import('@/app/api/theme/sync/route').POST;
  let prevVercel: string | undefined;

  beforeAll(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'theme-sync-'));
    fs.mkdirSync(path.join(tempDir, 'src', 'app'), { recursive: true });
    fs.mkdirSync(path.join(tempDir, 'config', 'themes'), { recursive: true });
    vi.spyOn(process, 'cwd').mockReturnValue(tempDir);
    vi.resetModules();
    const route = await import('@/app/api/theme/sync/route');
    POST = route.POST;
  });

  beforeEach(() => {
    prevVercel = process.env.VERCEL;
  });

  afterEach(() => {
    if (prevVercel === undefined) {
      delete process.env.VERCEL;
    } else {
      process.env.VERCEL = prevVercel;
    }
  });

  afterAll(() => {
    vi.restoreAllMocks();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('refuses to write to disk on Vercel and says why', async () => {
    process.env.VERCEL = '1';
    const res = await POST(new Request('http://x/api/theme/sync', { method: 'POST', body: JSON.stringify({ preset: { id: 'x', name: 'x', tokens: {} } }) }));
    expect(res.status).toBe(409);
    const body = await res.json();
    expect(body.readOnly).toBe(true);
    expect(body.hint).toMatch(/export/i);
    expect(fs.existsSync(path.join(tempDir, 'currentdesigntheme.md'))).toBe(false);
    expect(fs.existsSync(path.join(tempDir, 'src', 'app', 'current-theme-tokens.css'))).toBe(false);
    expect(fs.readdirSync(path.join(tempDir, 'config', 'themes'))).toHaveLength(0);
  });

  it('writes currentdesigntheme.md into the temp dir and not the repo when VERCEL is unset', async () => {
    const repoThemePath = path.join(repoRoot, 'currentdesigntheme.md');
    const beforeContent = fs.readFileSync(repoThemePath, 'utf8');
    const beforeMtime = fs.statSync(repoThemePath).mtimeMs;

    delete process.env.VERCEL;
    const res = await POST(
      new Request('http://x/api/theme/sync', {
        method: 'POST',
        body: JSON.stringify({
          preset: {
            id: 'temp-sync-check',
            name: 'Temp Sync Check',
            tokens: {
              primary_bg: '#F6F7F5',
              secondary_bg: '#ECEFF2',
              surface_card: '#FBFCFB',
              text_primary: '#111318',
              text_secondary: '#525866',
              text_muted: '#646A78',
              accent: '#2446C8',
              slate_steel: '#BCC2CC',
              border_subtle: 'rgba(17, 19, 24, 0.13)',
              border_accent: 'rgba(36, 70, 200, 0.35)',
            },
          },
        }),
      }),
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);

    const tempThemePath = path.join(tempDir, 'currentdesigntheme.md');
    expect(fs.existsSync(tempThemePath)).toBe(true);
    expect(fs.readFileSync(tempThemePath, 'utf8')).toContain('Temp Sync Check');

    expect(fs.statSync(repoThemePath).mtimeMs).toBe(beforeMtime);
    expect(fs.readFileSync(repoThemePath, 'utf8')).toBe(beforeContent);
  });
});
