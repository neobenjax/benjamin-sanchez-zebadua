import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import fs from 'node:fs';
import path from 'node:path';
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
    '/%2F%2Fevil.example/cv.pdf',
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
    expect(document.querySelector(`a[href="${href}"]`)).toBeNull();
  });

  it('returns the path for safe same-origin files only when status is ready', () => {
    expect(resolveCvLink({ href: '/cv/master.pdf', status: 'ready' })).toBe('/cv/master.pdf');
    expect(resolveCvLink({ href: '/cv/master.pdf', status: 'todo' })).toBeNull();
  });
});

describe('guard: a CV tailored to one employer is never published (SIDE-57, D-017)', () => {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
    .split('\0')
    .filter(Boolean);
  const binary = /\.(png|jpe?g|webp|ico|gif|woff2?|ttf|otf|mp4|svg)$/i;
  const self = 'src/test/v2/cvButton.test.tsx';
  const employer = /commission+ai?res/i;

  it('no tracked file is named after that employer', () => {
    expect(tracked.filter((f) => employer.test(path.basename(f)))).toEqual([]);
  });

  it('no tracked text file or config mentions that employer', () => {
    const hits = tracked
      .filter((f) => f !== self && !binary.test(f))
      .filter((f) => {
        const buf = fs.readFileSync(path.join(root, f));
        return employer.test(buf.toString('latin1'));
      });
    expect(hits).toEqual([]);
  });

  it('no document under public/ (PDF or other) mentions that employer', () => {
    const docs = tracked.filter((f) => f.startsWith('public/') && !binary.test(f));
    expect(docs.length).toBeGreaterThan(0);
    const hits = docs.filter((f) => employer.test(fs.readFileSync(path.join(root, f)).toString('latin1')));
    expect(hits).toEqual([]);
  });

  it('the configured CV href does not point at that employer', () => {
    const cv = SITE.cv as CvConfig;
    expect(employer.test(cv.href)).toBe(false);
  });
});
