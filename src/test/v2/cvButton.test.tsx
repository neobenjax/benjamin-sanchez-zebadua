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
  const pdfStrippedEmployer = new RegExp(['commis', 'sion?aires?'].join(''), 'i');

  function pdfMentionsEmployer(buf: Buffer): boolean {
    if (employer.test(buf.toString('latin1'))) return true;

    let offset = 0;
    while (offset < buf.length) {
      const streamIdx = buf.indexOf('stream', offset);
      if (streamIdx === -1) break;
      let dataStart = streamIdx + 6;
      if (buf[dataStart] === 0x0d) dataStart++;
      if (buf[dataStart] === 0x0a) dataStart++;

      const endIdx = buf.indexOf('endstream', dataStart);
      if (endIdx === -1) break;

      const slice = buf.subarray(dataStart, endIdx);
      try {
        const inflated = zlib.inflateSync(slice).toString('latin1');
        if (employer.test(inflated)) return true;
        if (pdfStrippedEmployer.test(inflated.replace(/[^A-Za-z]/g, ''))) return true;
      } catch {
        // ignore blocks that fail to inflate
      }
      offset = endIdx + 9;
    }
    return false;
  }

  function fileMentionsEmployer(relPath: string): boolean {
    const buf = fs.readFileSync(path.join(root, relPath));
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

  it('the configured CV href does not point at that employer', () => {
    const cv = SITE.cv as CvConfig;
    expect(employer.test(cv.href)).toBe(false);
  });
});
