import path from 'node:path';
import type { Metadata } from 'next';
import Link from 'next/link';
import SiteFooter from '@/components/v2/SiteFooter';
import { LATEST_POSTS } from '@/data/posts';
import { loadArticleIndex } from '@/lib/articles';
import './articles.css';

export const metadata: Metadata = {
  title: 'Articles | Benjamin Sanchez Zebadua',
  description: 'Posts and articles by Benjamin Sanchez Zebadua, newest first.',
  alternates: { canonical: '/articles' },
  openGraph: {
    url: '/articles',
    title: 'Articles | Benjamin Sanchez Zebadua',
  },
};

function formatDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-CA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export default function ArticlesPage() {
  const entries = loadArticleIndex(path.join(process.cwd(), 'content', 'articles'), LATEST_POSTS);

  return (
    <>
      <main id="main-content" className="v2 v2-wrap v2-page">
        <header className="v2-page-head">
          <h1 className="v2-page-h1">Articles</h1>
          <p className="v2-page-lead">
            Newest first. Recent posts open on LinkedIn for now. The older posts from this site come last.
          </p>
        </header>
        <ol className="v2-articles" aria-label="Articles, newest first">
          {entries.map((entry) => (
            <li key={entry.slug} className="v2-article" data-source={entry.source}>
              <p className="v2-article-meta">
                <time dateTime={entry.date}>{formatDate(entry.date)}</time>
                <span className="v2-article-source">
                  {entry.source === 'linkedin' ? 'LinkedIn' : 'This site'}
                </span>
              </p>
              <h2 className="v2-article-title">
                {entry.external ? (
                  <a
                    className="v2-link-plain"
                    href={entry.href}
                    target="_blank"
                    rel="noopener"
                    aria-label={`Read on LinkedIn: ${entry.title}`}
                  >
                    {entry.title}
                  </a>
                ) : (
                  <Link className="v2-link-plain" href={entry.href}>
                    {entry.title}
                  </Link>
                )}
              </h2>
              {entry.summary.trim() !== '' && (
                <p className="v2-article-summary">{entry.summary}</p>
              )}
            </li>
          ))}
        </ol>
      </main>
      <SiteFooter />
    </>
  );
}
