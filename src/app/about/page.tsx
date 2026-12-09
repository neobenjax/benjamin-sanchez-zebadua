// About page (SIDE 56, spec 012-about). Keep noindex until Benjamin approves the copy (SC-001).
import type { Metadata } from 'next';
import Link from 'next/link';
import SiteFooter from '@/components/v2/SiteFooter';
import {
  ABOUT_ARTICLE_SLUG,
  ABOUT_COPY,
  ABOUT_DRAFTS,
  ABOUT_HOBBIES,
  ABOUT_PHOTO,
  showAboutDrafts,
  type AboutDraftSection,
} from '@/data/about';
import { articleHref, getArticle } from '@/lib/articles';
import './about.css';

export const metadata: Metadata = {
  title: 'About | Benjamin Sanchez Zebadua',
  description: 'How I work and what I spend time on away from the keyboard.',
  alternates: { canonical: '/about' },
  openGraph: {
    url: '/about',
    title: 'About | Benjamin Sanchez Zebadua',
  },
  robots: { index: false, follow: true },
};

function AboutDrafts({ section, visible }: { section: AboutDraftSection; visible: boolean }) {
  if (!visible) return null;
  const items = ABOUT_DRAFTS.filter((d) => d.section === section);
  if (items.length === 0) return null;

  return (
    <>
      {items.map((d) => (
        <aside key={d.id} className="v2-draft v2-about-draft" data-draft="true" data-draft-id={d.id}>
          <p>
            <strong>Draft, hidden in production.</strong> {d.text}
          </p>
          <p className="v2-about-question">Question for Benjamin: {d.question}</p>
        </aside>
      ))}
    </>
  );
}

export default function AboutPage() {
  const draftsVisible = showAboutDrafts();
  const article = getArticle(ABOUT_ARTICLE_SLUG);

  return (
    <>
      <main id="main-content" className="v2 v2-wrap v2-page v2-about">
        <div className="v2-about-intro">
          <header className="v2-page-head">
            <h1 className="v2-page-h1">About</h1>
            <p className="v2-page-lead">{ABOUT_COPY.lead}</p>
            <Link href="/" className="v2-link v2-page-back">
              Back to home
            </Link>
          </header>

          <figure className="v2-about-photo" data-testid="about-photo">
            <picture>
              <source srcSet={ABOUT_PHOTO.webp} type="image/webp" />
              <img
                src={ABOUT_PHOTO.src}
                alt={ABOUT_PHOTO.alt}
                width={ABOUT_PHOTO.width}
                height={ABOUT_PHOTO.height}
                decoding="async"
              />
            </picture>
          </figure>
        </div>

        <section className="v2-about-section" aria-labelledby="about-path">
          <h2 id="about-path" className="v2-h2">
            From Mexico to Canada
          </h2>
          <p>{ABOUT_COPY.pathLead}</p>
          <p>
            {ABOUT_COPY.pathArticlePrefix}
            <Link href={articleHref(ABOUT_ARTICLE_SLUG)} className="v2-link">
              {article ? article.title : ABOUT_ARTICLE_SLUG}
            </Link>
            .
          </p>
          <AboutDrafts section="path" visible={draftsVisible} />
        </section>

        <section className="v2-about-section" aria-labelledby="about-work">
          <h2 id="about-work" className="v2-h2">
            How I work
          </h2>
          <p>{ABOUT_COPY.work}</p>
        </section>

        <section className="v2-about-section" aria-labelledby="about-hobbies">
          <h2 id="about-hobbies" className="v2-h2">
            Off the clock
          </h2>
          <ul aria-label="Hobbies" className="v2-about-hobbies">
            {ABOUT_HOBBIES.map((hobby) => (
              <li key={hobby.id}>
                <figure>
                  <img
                    src={hobby.src}
                    srcSet={hobby.srcSet}
                    sizes="(min-width: 64rem) 20rem, (min-width: 40rem) 45vw, 100vw"
                    alt={hobby.alt}
                    width={hobby.width}
                    height={hobby.height}
                    loading="lazy"
                    decoding="async"
                  />
                  <figcaption>{hobby.label}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
          <AboutDrafts section="hobbies" visible={draftsVisible} />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
