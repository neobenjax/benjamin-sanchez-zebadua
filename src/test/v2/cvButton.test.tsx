import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import React from 'react';
import Hero from '@/components/v2/Hero';
import { SITE } from '@/data/site';
import { resolveCvLink, type CvConfig } from '@/lib/cv';

const root = path.resolve(import.meta.dirname, '../../..');
const publicFile = '/benjamin-cv.pdf'; // an existing file in public/, used only as a test input

function getPdfStreams(buf: Buffer): string[] {
  const streams: string[] = [];
  let offset = 0;

  while (offset < buf.length) {
    const streamIdx = buf.indexOf('stream', offset);
    if (streamIdx === -1) break;

    const prev = streamIdx === 0 ? 0x20 : buf[streamIdx - 1];
    const isValidPrev =
      prev === 0x20 || prev === 0x09 || prev === 0x0a || prev === 0x0d || prev === 0x0c || prev === 0x3e;
    const after = streamIdx + 6;
    const hasLf = buf[after] === 0x0a;
    const hasCrLf = buf[after] === 0x0d && buf[after + 1] === 0x0a;

    if (!isValidPrev || (!hasLf && !hasCrLf)) {
      offset = streamIdx + 6;
      continue;
    }

    const dataStart = hasCrLf ? after + 2 : after + 1;
    const endIdx = buf.indexOf('endstream', dataStart);
    if (endIdx === -1) break;

    const slice = buf.subarray(dataStart, endIdx);
    try {
      streams.push(zlib.inflateSync(slice, { maxOutputLength: 32 * 1024 * 1024 }).toString('latin1'));
    } catch {
      streams.push(slice.toString('latin1'));
    }
    offset = endIdx + 9;
  }

  return streams;
}

function decodeUtf16BeHex(hex: string): string {
  const clean = hex.replace(/\s+/g, '');
  if (clean.length === 2) return String.fromCharCode(parseInt(clean, 16));
  if (clean.length < 4 || clean.length % 4 !== 0) return '';
  return Buffer.from(clean, 'hex').swap16().toString('utf16le');
}

function parseCMapStreams(streams: string[]): Map<string, string> {
  const cmap = new Map<string, string>();

  for (const stream of streams) {
    if (!stream.includes('endbfchar') && !stream.includes('endbfrange')) continue;
    if (!stream.includes('beginbfchar') && !stream.includes('beginbfrange')) continue;

    for (const block of stream.matchAll(/beginbfchar\b([\s\S]*?)endbfchar/g)) {
      for (const pair of block[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g)) {
        cmap.set(pair[1].toUpperCase(), decodeUtf16BeHex(pair[2]));
      }
    }

    for (const block of stream.matchAll(/beginbfrange\b([\s\S]*?)endbfrange/g)) {
      for (const entry of block[1].matchAll(
        /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(?:\[([\s\S]*?)\]|<([0-9A-Fa-f]+)>)/g
      )) {
        const loHex = entry[1];
        const hiHex = entry[2];
        if (loHex.length > 8 || hiHex.length > 8) continue;
        const lo = parseInt(loHex, 16);
        const hi = parseInt(hiHex, 16);
        if (!Number.isSafeInteger(lo) || !Number.isSafeInteger(hi) || hi < lo || hi - lo > 65536) continue;

        if (entry[3] !== undefined) {
          const dsts = Array.from(entry[3].matchAll(/<([0-9A-Fa-f]+)>/g), (m) => m[1]);
          for (let code = lo, idx = 0; code <= hi && idx < dsts.length; code++, idx++) {
            const key = code.toString(16).toUpperCase().padStart(loHex.length, '0');
            cmap.set(key, decodeUtf16BeHex(dsts[idx]));
          }
        } else if (entry[4] !== undefined) {
          const baseDstHex = entry[4];
          const baseDst = parseInt(baseDstHex, 16);
          if (Number.isNaN(baseDst)) continue;
          for (let code = lo; code <= hi; code++) {
            const key = code.toString(16).toUpperCase().padStart(loHex.length, '0');
            const dstHex = (baseDst + (code - lo)).toString(16).toUpperCase().padStart(baseDstHex.length, '0');
            cmap.set(key, decodeUtf16BeHex(dstHex));
          }
        }
      }
    }
  }

  return cmap;
}

function decodeHexString(hex: string, cmap: Map<string, string>): string {
  const clean = hex.replace(/\s+/g, '').toUpperCase();
  let out = '';
  for (let i = 0; i < clean.length; i += 4) {
    const code = clean.slice(i, i + 4);
    if (code.length === 4) {
      out += cmap.get(code) ?? String.fromCharCode(parseInt(code, 16) & 0xff);
    } else if (code.length >= 2) {
      out += String.fromCharCode(parseInt(code.slice(0, 2), 16) & 0xff);
    }
  }
  return out;
}

function extractStreamText(stream: string, cmap: Map<string, string>): string {
  if (!stream.includes('Tj') && !stream.includes('TJ')) return '';
  const pieces: string[] = [];
  const textOpRe = /(?:\[([^\]]*?)\]\s*TJ\b|(<[0-9A-Fa-f\s]+>|\((?:\\.|[^\\()])*\))\s*Tj\b)/g;

  for (const op of stream.matchAll(textOpRe)) {
    const body = op[1] ?? op[2] ?? '';
    for (const token of body.matchAll(/<([0-9A-Fa-f\s]+)>|\(((?:\\.|[^\\()])*)\)/g)) {
      if (token[1] !== undefined) {
        pieces.push(decodeHexString(token[1], cmap));
      } else if (token[2] !== undefined) {
        pieces.push(token[2]);
      }
    }
  }

  return pieces.join('');
}

export function extractPdfText(buf: Buffer): string {
  const streams = getPdfStreams(buf);
  const cmap = parseCMapStreams(streams);
  return streams
    .map((stream) => extractStreamText(stream, cmap))
    .filter(Boolean)
    .join('\n');
}

describe('CV button config (SIDE-57, US-021)', () => {
  it('site data has one cv entry shaped { href, status }, and the default status is todo', () => {
    expect(SITE.cv).toEqual(expect.objectContaining({ status: 'todo' }));
    expect(typeof SITE.cv.href).toBe('string');
    expect(Object.keys(SITE.cv).sort()).toEqual(['href', 'status']);
  });
});

describe('Hero CV slot, todo config (SIDE-57, us-021-ac1)', () => {
  it('shows no CV download link while cv.status is todo', () => {
    render(<Hero cv={{ href: publicFile, status: 'todo' }} />);
    expect(screen.queryByRole('link', { name: /cv/i })).toBeNull();
    expect(document.querySelector('a[download]')).toBeNull();
  });

  it('the default config renders nothing in the CV slot: no link, no "soon" text, no empty element (D-058, Benjamin chose to hide it)', () => {
    render(<Hero />);
    expect(SITE.cv.status).toBe('todo');
    expect(screen.queryByRole('link', { name: /cv/i })).toBeNull();
    expect(screen.queryByText(/cv/i)).toBeNull();
    expect(document.querySelector('.v2-cv-slot')).toBeNull();
    const row = document.querySelector('.v2-cta-row')!;
    expect(row.children).toHaveLength(2);
    expect(Array.from(row.querySelectorAll('a')).map((a) => a.textContent)).toEqual(['Email me', 'LinkedIn']);
  });
});

describe('Hero CV slot, ready config (SIDE-57, us-021-ac2)', () => {
  it('renders a download link to the configured file in public/', () => {
    expect(fs.existsSync(path.join(root, 'public', publicFile))).toBe(true);
    render(<Hero cv={{ href: publicFile, status: 'ready' }} />);
    const link = screen.getByRole('link', { name: /cv/i });
    expect(link).toHaveAttribute('href', publicFile);
    expect(link).toHaveAttribute('download');
    expect(screen.queryByText(/soon/i)).toBeNull();
    expect(document.querySelector('.v2-cv-slot')).toBeNull();
  });

  it('accepts a file in a public/ subfolder', () => {
    render(<Hero cv={{ href: '/cv/benjamin-sanchez-zebadua.pdf', status: 'ready' }} />);
    expect(screen.getByRole('link', { name: /cv/i })).toHaveAttribute('href', '/cv/benjamin-sanchez-zebadua.pdf');
  });

  it('has no axe violations with the ready config', async () => {
    const { container } = render(<Hero cv={{ href: publicFile, status: 'ready' }} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('CV href is limited to same-origin files in public/ (SIDE-57)', () => {
  const unsafe = [
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    ' javascript:alert(1)',
    'java\tscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'https://evil.example/cv.pdf',
    'http://evil.example/cv.pdf',
    '//evil.example/cv.pdf',
    '/\\evil.example/cv.pdf',
    '\\\\evil.example\\cv.pdf',
    '../benjamin-cv.pdf',
    '/../benjamin-cv.pdf',
    '/cv/../../secret.pdf',
    '/cv/%2e%2e/%2e%2e/secret.pdf',
    '/cv/%252e%252e/secret.pdf',
    '/cv/%25252525252e%25252525252e/secret.pdf',
    '/%2F%2Fevil.example/cv.pdf',
    '/%25252525252fevil.example/cv.pdf',
    '/%25252525255cevil.example/cv.pdf',
    '/cv%2Fmaster.pdf',
    '/cv/master%2Epdf',
    '/\uFF0Fevil.example/cv.pdf',
    '/\uFF3Cevil.example/cv.pdf',
    '/cv/\uFF0E\uFF0E/secret.pdf',
    '/cv\u2044evil.pdf',
    '/cv/a\u200Bb.pdf',
    '/cv/file\u202Efdp.pdf',
    '/cv/a\u0085b.pdf',
    '/http:evil.example/cv.pdf',
    '/user@evil.example/cv.pdf',
    '/cv/a"b.pdf',
    '/cv/<b>.pdf',
    '/cv/foo./file.pdf',
    '/cv/foo../file.pdf',
    '/cv/.../file.pdf',
    '/cv/..pdf',
    '/' + 'a'.repeat(100000) + '.pdf',
    '/cv/benjamin sanchez.pdf',
    '/cv/file.pdf?next=https://evil.example',
    '/cv/file.pdf#x',
    '/cv/',
    '/cv/no-extension',
    '',
  ];

  it.each(unsafe)('rejects %j and shows nothing in the CV slot', (href) => {
    expect(resolveCvLink({ href, status: 'ready' })).toBeNull();
    render(<Hero cv={{ href, status: 'ready' }} />);
    expect(screen.queryByRole('link', { name: /cv/i })).toBeNull();
    expect(Array.from(document.querySelectorAll('a')).some((a) => a.getAttribute('href') === href)).toBe(false);
  });

  it.each([
    '/cv/master.pdf',
    '/cv/benjamin-sanchez-zebadua.pdf',
    '/benjamin-cv.pdf',
    '/cv/v2_final.2026.pdf',
  ])('returns %j for safe same-origin files only when status is ready', (href) => {
    expect(resolveCvLink({ href, status: 'ready' })).toBe(href);
    expect(resolveCvLink({ href, status: 'todo' })).toBeNull();
  });
});

describe('guard: a CV tailored to one employer is never published (SIDE-57, D-017)', () => {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
    .split('\0')
    .filter(Boolean);
  const publicDir = path.join(root, 'public');
  const publicFiles = fs.existsSync(publicDir)
    ? (fs.readdirSync(publicDir, { recursive: true }) as string[])
        .map((rel) => `public/${rel.split(path.sep).join('/')}`)
        .filter((rel) => fs.statSync(path.join(root, rel)).isFile())
    : [];
  const binary = /\.(png|jpe?g|webp|ico|gif|woff2?|ttf|otf|mp4)$/i;
  const self = 'src/test/v2/cvButton.test.tsx';
  const employer = /com+is+ion+[\s._-]*ai?re/i;

  function pdfMentionsEmployer(buf: Buffer): boolean {
    if (employer.test(buf.toString('latin1'))) return true;

    const streams = getPdfStreams(buf);
    for (const stream of streams) {
      if (employer.test(stream)) return true;
    }

    const cmap = parseCMapStreams(streams);
    const decoded = streams
      .map((stream) => extractStreamText(stream, cmap))
      .filter(Boolean)
      .join('\n');

    if (employer.test(decoded)) return true;
    if (employer.test(decoded.replace(/[^A-Za-z]/g, ''))) return true;

    return false;
  }

  function fileMentionsEmployer(relPath: string): boolean {
    const full = path.join(root, relPath);
    if (!fs.existsSync(full)) return false;
    const buf = fs.readFileSync(full);
    if (/\.pdf$/i.test(relPath)) return pdfMentionsEmployer(buf);
    return employer.test(buf.toString('latin1'));
  }

  it('no tracked or public/ file path mentions that employer', () => {
    const allPaths = Array.from(new Set([...tracked, ...publicFiles]));
    expect(allPaths.filter((f) => employer.test(f))).toEqual([]);
  });

  it('no tracked text file or config mentions that employer', () => {
    const hits = tracked
      .filter((f) => f !== self && !binary.test(f))
      .filter((f) => fileMentionsEmployer(f));
    expect(hits).toEqual([]);
  });

  it('no file under public/ (PDF or other, tracked or untracked) mentions that employer', () => {
    expect(publicFiles.length).toBeGreaterThan(0);
    const hits = publicFiles.filter((f) => fileMentionsEmployer(f));
    expect(hits).toEqual([]);
  });

  it('PDF scanner flags deflated employer text and passes on public/benjamin-cv.pdf', () => {
    const sampleText = `(${['Commis', 'sionaires'].join('')}) Tj`;
    const samplePdf = Buffer.concat([
      Buffer.from('stream\n'),
      zlib.deflateSync(Buffer.from(sampleText)),
      Buffer.from('\nendstream'),
    ]);
    expect(pdfMentionsEmployer(samplePdf)).toBe(true);
    expect(pdfMentionsEmployer(fs.readFileSync(path.join(root, 'public', publicFile)))).toBe(false);
  });

  it('extractPdfText decodes ToUnicode CMaps in public/benjamin-cv.pdf', () => {
    const buf = fs.readFileSync(path.join(root, 'public', publicFile));
    const lettersOnly = extractPdfText(buf).replace(/[^A-Za-z]/g, '').toLowerCase();
    expect(lettersOnly).toContain('benjamin');
    expect(lettersOnly).toContain('sanchez');
  });

  it('PDF scanner flags deflated ToUnicode CMap + hex Tj and TJ arrays', () => {
    const name = ['Commis', 'sionaires'].join('');
    const bfcharLines = Array.from(name, (ch, i) => {
      const gid = (i + 1).toString(16).toUpperCase().padStart(4, '0');
      const uni = ch.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0');
      return `<${gid}> <${uni}>`;
    }).join('\n');
    const cmap = [
      'begincmap',
      `${name.length} beginbfchar`,
      bfcharLines,
      'endbfchar',
      'endcmap',
    ].join('\n');

    const allGids = Array.from(name, (_, i) => (i + 1).toString(16).toUpperCase().padStart(4, '0')).join('');
    const tjContent = `BT <${allGids}> Tj ET`;
    const tjPdf = Buffer.concat([
      Buffer.from('stream\n'),
      zlib.deflateSync(Buffer.from(cmap)),
      Buffer.from('\nendstream\nstream\n'),
      zlib.deflateSync(Buffer.from(tjContent)),
      Buffer.from('\nendstream'),
    ]);
    expect(pdfMentionsEmployer(tjPdf)).toBe(true);

    const tjArrayParts = Array.from(name, (_, i) => `<${(i + 1).toString(16).toUpperCase().padStart(4, '0')}>`).join(' -20 ');
    const tjArrayContent = `BT [${tjArrayParts}] TJ ET`;
    const tjArrayPdf = Buffer.concat([
      Buffer.from('stream\n'),
      zlib.deflateSync(Buffer.from(cmap)),
      Buffer.from('\nendstream\nstream\n'),
      zlib.deflateSync(Buffer.from(tjArrayContent)),
      Buffer.from('\nendstream'),
    ]);
    expect(pdfMentionsEmployer(tjArrayPdf)).toBe(true);
  });

  it('PDF scanner does not get fooled by "upstream" before a deflated stream', () => {
    const sampleText = `(${['Commis', 'sionaires'].join('')}) Tj`;
    const samplePdf = Buffer.concat([
      Buffer.from('% upstream\nstream\n'),
      zlib.deflateSync(Buffer.from(sampleText)),
      Buffer.from('\nendstream'),
    ]);
    expect(pdfMentionsEmployer(samplePdf)).toBe(true);
  });

  it('PDF scanner handles odd-byte ToUnicode destinations without throwing', () => {
    const name = ['Commis', 'sionaires'].join('');
    const bfcharLines = [
      '<0001> <004142>',
      ...Array.from(name, (ch, i) => {
        const gid = (i + 2).toString(16).toUpperCase().padStart(4, '0');
        const uni = ch.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0');
        return `<${gid}> <${uni}>`;
      }),
    ].join('\n');
    const cmap = ['begincmap', `${name.length + 1} beginbfchar`, bfcharLines, 'endbfchar', 'endcmap'].join('\n');
    const allGids = Array.from(name, (_, i) => (i + 2).toString(16).toUpperCase().padStart(4, '0')).join('');
    const pdf = Buffer.concat([
      Buffer.from('stream\n'),
      zlib.deflateSync(Buffer.from(cmap)),
      Buffer.from('\nendstream\nstream\n'),
      zlib.deflateSync(Buffer.from(`BT <${allGids}> Tj ET`)),
      Buffer.from('\nendstream'),
    ]);
    expect(() => pdfMentionsEmployer(pdf)).not.toThrow();
    expect(pdfMentionsEmployer(pdf)).toBe(true);
  });

  it('PDF scanner handles non-safe-integer bfrange bounds without hanging or throwing', () => {
    const cmap = 'begincmap\n1 beginbfrange\n<0020000000000000> <0020000000000000> <0041>\nendbfrange\nendcmap';
    const pdf = Buffer.concat([
      Buffer.from('stream\n'),
      zlib.deflateSync(Buffer.from(cmap)),
      Buffer.from('\nendstream'),
    ]);
    const start = performance.now();
    expect(() => pdfMentionsEmployer(pdf)).not.toThrow();
    expect(pdfMentionsEmployer(pdf)).toBe(false);
    expect(performance.now() - start).toBeLessThan(500);
  });

  it('PDF scanner scans a 2 MB binary stream within 1500 ms', () => {
    const size = 2 * 1024 * 1024;
    const payload = Buffer.alloc(size);
    let seed = 0x12345678;
    for (let i = 0; i < size; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      payload[i] = (seed >>> 24) & 0xff;
    }
    const pdf = Buffer.concat([Buffer.from('stream\n'), payload, Buffer.from('\nendstream')]);
    const start = performance.now();
    expect(pdfMentionsEmployer(pdf)).toBe(false);
    expect(performance.now() - start).toBeLessThan(1500);
  });

  it('the configured CV href does not point at that employer', () => {
    const cv = SITE.cv as CvConfig;
    expect(employer.test(cv.href)).toBe(false);
  });
});
