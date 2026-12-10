import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const publicDir = path.join(root, 'public');
const BMARK_PATH =
  'M1 1h30v30H1zM10 7.5h7.2a4.3 4.3 0 0 1 0 8.6H10zM10 16.1h8.4a4.2 4.2 0 0 1 0 8.4H10z';

describe('favicon and app icon set (D-081)', () => {
  it('public/favicon.svg is under 4 KB and contains the B mark path', () => {
    const svgPath = path.join(publicDir, 'favicon.svg');
    const stats = fs.statSync(svgPath);
    expect(stats.size).toBeLessThan(4096);

    const svg = fs.readFileSync(svgPath, 'utf8');
    expect(svg).toContain(BMARK_PATH);
  });

  it('every icon referenced by layout metadata and site.webmanifest exists', () => {
    const layoutSource = fs.readFileSync(path.join(root, 'src/app/layout.tsx'), 'utf8');
    const manifestPath = path.join(publicDir, 'site.webmanifest');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
      icons: Array<{ src: string; sizes: string; type: string; purpose?: string }>;
      theme_color: string;
      background_color: string;
    };

    const expectedLayoutIcons = ['/favicon.ico', '/favicon-96x96.png', '/favicon.svg', '/apple-touch-icon.png'];
    for (const iconUrl of expectedLayoutIcons) {
      expect(layoutSource).toContain(iconUrl);
      expect(fs.existsSync(path.join(publicDir, iconUrl.replace(/^\//, '')))).toBe(true);
    }

    expect(manifest.icons.length).toBeGreaterThanOrEqual(4);
    for (const entry of manifest.icons) {
      const filePath = path.join(publicDir, entry.src.replace(/^\//, ''));
      expect(fs.existsSync(filePath)).toBe(true);
    }
    expect(manifest.theme_color).toBe('#F6F7F5');
    expect(manifest.background_color).toBe('#F6F7F5');
  });

  it('public/favicon.ico starts with the ICO header and holds 3 images', () => {
    const ico = fs.readFileSync(path.join(publicDir, 'favicon.ico'));
    expect(ico.length).toBeGreaterThan(6 + 3 * 16);
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    expect(ico.readUInt16LE(4)).toBe(3);
  });
});
