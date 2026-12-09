import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { axe } from 'vitest-axe';
import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import AboutPage, { metadata } from '@/app/about/page';
import {
  ABOUT_ARTICLE_SLUG,
  ABOUT_DRAFTS,
  ABOUT_HOBBIES,
  ABOUT_PHOTO,
  showAboutDrafts,
} from '@/data/about';
import { SITE } from '@/data/site';
import { articleHref, getArticle } from '@/lib/articles';
import { lintVoice } from '@/lib/voiceLint';

const PUBLIC_DIR = path.join(process.cwd(), 'public');
const ALT = 'Benjamin seated in a classroom, resting an arm on the back of a chair.';

function renderAbout(env: 'production' | 'preview' | undefined) {
  if (env === undefined) vi.stubEnv('VERCEL_ENV', '');
  else vi.stubEnv('VERCEL_ENV', env);
  return render(<AboutPage />);
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('/about page (SIDE 56, us-020-ac1)', () => {
  it('has one h1 "About", main#main-content, a footer, no lorem and no em dash', () => {
    const { container } = renderAbout('production');
    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('About');
    expect(container.querySelector('main#main-content')).not.toBeNull();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(container.textContent ?? '').not.toMatch(/\blorem\b/i);
    expect(container.textContent ?? '').not.toContain('\u2014');
  });

  it('keeps the title, canonical URL and noindex until Benjamin approves the copy (SC-001)', () => {
    expect(String(metadata.title)).toMatch(/^About \| Benjamin Sanchez Zebadua$/);
    expect(metadata.alternates?.canonical).toBe('/about');
    expect(metadata.robots).toMatchObject({ index: false, follow: true });
  });

  it.each(['production', 'preview', undefined] as const)(
    'passes the voice lint in every environment (VERCEL_ENV=%s)',
    (env) => {
      const { container } = renderAbout(env);
      const main = container.querySelector('main#main-content') as HTMLElement;
      expect(lintVoice(main.textContent ?? '')).toEqual([]);
    },
  );

  it('passes the voice lint for every draft line and every draft question', () => {
    expect(ABOUT_DRAFTS.length).toBeGreaterThan(0);
    for (const d of ABOUT_DRAFTS) {
      expect(lintVoice(d.text), d.id).toEqual([]);
      expect(lintVoice(d.question), d.id).toEqual([]);
    }
  });

  it('gives every image alt text, and the photo uses post 003 cover with the exact alt text', () => {
    for (const env of ['production', 'preview'] as const) {
      const { container, unmount } = renderAbout(env);
      const imgs = Array.from(container.querySelectorAll('img'));
      expect(imgs.length).toBeGreaterThanOrEqual(1);
      for (const img of imgs) {
        expect((img.getAttribute('alt') ?? '').trim(), img.getAttribute('src') ?? '').not.toBe('');
      }
      const photo = within(screen.getByTestId('about-photo')).getByRole('img');
      expect(photo).toHaveAttribute('alt', ALT);
      expect(photo).toHaveAttribute('src', ABOUT_PHOTO.src);
      expect(photo.getAttribute('width')).toBe(String(ABOUT_PHOTO.width));
      expect(photo.getAttribute('height')).toBe(String(ABOUT_PHOTO.height));
      const source = screen.getByTestId('about-photo').querySelector('source[type="image/webp"]');
      expect(source?.getAttribute('srcset')).toBe(ABOUT_PHOTO.webp);
      unmount();
    }
  });

  it('shows no illustrations or other images in production: the photo is the only image', () => {
    const { container } = renderAbout('production');
    expect(container.querySelectorAll('img')).toHaveLength(1);
    expect(container.querySelectorAll('svg image, canvas, video')).toHaveLength(0);
  });

  it('uses the same photo, local files and alt text as post 003 (one source of truth)', () => {
    expect(ABOUT_ARTICLE_SLUG).toBe('003-intentionality-and-milestones');
    expect(ABOUT_PHOTO.src).toMatch(/^\/images\/posts\/003-[^/]+\/final-day-cover\.jpg$/);
    expect(ABOUT_PHOTO.alt).toBe(ALT);
    const article = getArticle(ABOUT_ARTICLE_SLUG);
    expect(article?.coverImage).toBe(ABOUT_PHOTO.src);
    expect(article?.coverAlt).toBe(ABOUT_PHOTO.alt);
    expect(ABOUT_PHOTO.webp).toBe(ABOUT_PHOTO.src.replace(/\.jpg$/, '.webp'));
    for (const file of [ABOUT_PHOTO.src, ABOUT_PHOTO.webp]) {
      expect(fs.existsSync(path.join(PUBLIC_DIR, file)), file).toBe(true);
    }
  });

  it('covers Mexico to Canada, how I work and the six hobbies (FR-001, FR-002, Q-D3)', () => {
    renderAbout('production');
    for (const name of [/from mexico to canada/i, /how i work/i, /off the clock/i]) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument();
    }
    const list = screen.getByRole('list', { name: /hobbies/i });
    expect(within(list).getAllByRole('listitem').map((li) => li.textContent?.trim())).toEqual([
      'Snowboarding',
      'Cycling',
      'Kayaking',
      'FPV drones',
      'Pets',
      'Games',
    ]);
    expect(ABOUT_HOBBIES.map((h) => h.label)).toEqual([
      'Snowboarding',
      'Cycling',
      'Kayaking',
      'FPV drones',
      'Pets',
      'Games',
    ]);
  });

  it('links to post 003 by its real title and path, and quotes no external person (D-054)', () => {
    const { container } = renderAbout('production');
    const article = getArticle(ABOUT_ARTICLE_SLUG);
    expect(article).not.toBeNull();
    const link = screen.getByRole('link', { name: article!.title });
    expect(link).toHaveAttribute('href', articleHref(ABOUT_ARTICLE_SLUG));
    expect(container.querySelectorAll('blockquote, q, cite')).toHaveLength(0);
  });

  it('keeps unconfirmed copy out of production and shows it labelled elsewhere', () => {
    expect(showAboutDrafts({ VERCEL_ENV: 'production' })).toBe(false);
    expect(showAboutDrafts({ VERCEL_ENV: 'preview' })).toBe(true);
    expect(showAboutDrafts({})).toBe(true);

    const prod = renderAbout('production');
    const prodHtml = prod.container.innerHTML;
    expect(prod.container.querySelectorAll('.v2-draft, [data-draft]')).toHaveLength(0);
    expect(prod.container.textContent ?? '').not.toMatch(/draft/i);
    for (const d of ABOUT_DRAFTS) {
      expect(prodHtml, d.id).not.toContain(d.text);
      expect(prodHtml, d.id).not.toContain(d.id);
    }
    prod.unmount();

    const preview = renderAbout('preview');
    const drafts = Array.from(preview.container.querySelectorAll('[data-draft="true"]'));
    expect(drafts).toHaveLength(ABOUT_DRAFTS.length);
    for (const el of drafts) {
      expect(el).toHaveClass('v2-draft');
      expect(el.textContent ?? '').toMatch(/^\s*Draft/);
    }
    for (const d of ABOUT_DRAFTS) {
      expect(preview.container.textContent ?? '', d.id).toContain(d.text);
    }
  });

  it('shows the home headline lines under "How I work" in production (Q-D2), with no draft slot for that section', () => {
    const { container } = renderAbout('production');
    const section = container.querySelector('section[aria-labelledby="about-work"]') as HTMLElement;
    expect(section.textContent).toContain(SITE.headline);
    expect(section.textContent).toContain(SITE.support);
    expect(ABOUT_DRAFTS.some((d) => (d.section as string) === 'work')).toBe(false);
  });

  it('has a draft slot for the extra move text, each hobby line and the illustrations, each with a question for Benjamin', () => {
    const sections = new Set(ABOUT_DRAFTS.map((d) => d.section));
    for (const s of ['path', 'hobbies', 'illustrations']) expect(sections.has(s as never), s).toBe(true);
    for (const d of ABOUT_DRAFTS) {
      expect(d.text.trim(), d.id).not.toBe('');
      expect(d.question.trim().endsWith('?'), d.id).toBe(true);
    }
    expect(new Set(ABOUT_DRAFTS.map((d) => d.id)).size).toBe(ABOUT_DRAFTS.length);
  });

  it.each(['production', 'preview'] as const)('has no axe violations (VERCEL_ENV=%s)', async (env) => {
    const { container } = renderAbout(env);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('/about indexing (Q-D5)', () => {
  it('stays noindex in this story: it switches to indexed in the PR that lands the final copy', () => {
    expect(metadata.robots).toMatchObject({ index: false });
  });
});
