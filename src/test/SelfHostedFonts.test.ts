import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// SIDE-69 (D-043): fonts are committed under src/fonts and loaded with next/font/local,
// so builds never download from fonts.googleapis.com / fonts.gstatic.com. A build-time
// download failed twice on CI and Vercel ("Can't resolve .../internal/font/google/font").
const root = process.cwd();
const fontsDir = path.join(root, 'src/fonts');

function listSource(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listSource(full);
    return /\.(ts|tsx|js|jsx|mjs|cjs|css)$/.test(entry.name) && !/\.test\./.test(entry.name) ? [full] : [];
  });
}

const sources = [...listSource(path.join(root, 'src')), ...listSource(path.join(root, 'scripts'))];

describe('fonts are self-hosted', () => {
  it('no source file imports next/font/google or links a font CDN', () => {
    const offenders = sources.filter((file) => {
      const text = fs.readFileSync(file, 'utf8');
      return /next\/font\/google|fonts\.googleapis\.com|fonts\.gstatic\.com/.test(text);
    });
    expect(offenders.map((f) => path.relative(root, f))).toEqual([]);
  });

  it('every font file referenced by src/app/fonts.ts exists', () => {
    const text = fs.readFileSync(path.join(root, 'src/app/fonts.ts'), 'utf8');
    const refs = [...text.matchAll(/'\.\.\/fonts\/([\w.-]+\.woff2)'/g)].map((m) => m[1]);
    expect(refs.length).toBeGreaterThan(0);
    for (const file of refs) {
      expect(fs.existsSync(path.join(fontsDir, file)), file).toBe(true);
    }
  });

  it('every committed font file is documented with its licence and checksum', () => {
    const readme = fs.readFileSync(path.join(fontsDir, 'README.md'), 'utf8');
    const files = fs.readdirSync(fontsDir).filter((f) => f.endsWith('.woff2'));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const row = readme.split('\n').find((line) => line.includes(`\`${file}\``));
      expect(row, `${file} needs a row in src/fonts/README.md`).toBeTruthy();
      const licence = row?.match(/\]\(licenses\/([\w.-]+\.txt)\)/)?.[1];
      expect(licence, `${file} needs a licence link`).toBeTruthy();
      expect(fs.existsSync(path.join(fontsDir, 'licenses', licence as string)), licence).toBe(true);
    }
  });

  it('licence files are the SIL Open Font License', () => {
    const dir = path.join(fontsDir, 'licenses');
    const files = fs.readdirSync(dir);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      expect(fs.readFileSync(path.join(dir, file), 'utf8'), file).toMatch(/SIL OPEN FONT LICENSE Version 1\.1/);
    }
  });
});
