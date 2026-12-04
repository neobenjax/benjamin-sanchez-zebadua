// Placeholder shipped in M1 so the nav has real routes (spec 003 FR-002, D-038). The M2/M3 page replaces this file.
import type { Metadata } from 'next';
import Image from 'next/image';
import SiteFooter from '@/components/v2/SiteFooter';
import { LATEST_POSTS } from '@/data/posts';

export const metadata: Metadata = {
  title: 'Articles | Benjamin Sanchez Zebadua',
  description: 'Recent writing on software engineering, open data, and agent evaluation.',
  alternates: { canonical: '/articles' },
  openGraph: {
    url: '/articles',
    title: 'Articles | Benjamin Sanchez Zebadua',
  },
};

export default function ArticlesPage() {
  return (
    <>
      <main id="main-content" className="v2 v2-wrap v2-page">
        <header className="v2-page-head">
          <h1 className="v2-page-h1">Articles</h1>
          <p className="v2-page-lead">Latest posts from LinkedIn. Full site-hosted articles are being moved here next.</p>
        </header>
        <div className="v2-posts">
          {LATEST_POSTS.map((p) => (
            <article key={p.id} className="v2-post">
              {p.image && (
                <div className="v2-post-frame">
                  <Image
                    className="v2-post-img"
                    src={p.image.src}
                    alt={p.image.alt}
                    width={960}
                    height={600}
                    loading="eager"
                    sizes="(min-width: 1024px) 30vw, 100vw"
                  />
                </div>
              )}
              <h2 className="v2-project-name">{p.title}</h2>
              <p>{p.excerpt}</p>
              <a
                className="v2-link"
                href={p.url}
                target="_blank"
                rel="noopener"
                aria-label={`Read on LinkedIn: ${p.title}`}
              >
                Read on LinkedIn
              </a>
            </article>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
