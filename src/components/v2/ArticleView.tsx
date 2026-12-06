import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Article } from '@/lib/articles';

const RASTER_IMAGE_EXT = /\.(png|jpe?g)$/i;

function toWebpSrc(src: string): string | null {
  if (!RASTER_IMAGE_EXT.test(src)) return null;
  return src.replace(RASTER_IMAGE_EXT, '.webp');
}

export default function ArticleView({ article }: { article: Article }) {
  const coverWebp = article.coverImage ? toWebpSrc(article.coverImage) : null;

  return (
    <article className="v2-art">
      <Link href="/articles" className="v2-art-back">
        All articles
      </Link>

      <header className="v2-art-head">
        {article.category.trim() !== '' && (
          <p className="v2-art-kicker">{article.category}</p>
        )}
        <h1 className="v2-art-h1">{article.title}</h1>
        {article.description.trim() !== '' && (
          <p className="v2-art-lead">{article.description}</p>
        )}
      </header>

      {article.coverImage && (
        <figure className="v2-art-cover">
          <picture>
            {coverWebp && <source srcSet={coverWebp} type="image/webp" />}
            <img
              data-cover="true"
              src={article.coverImage}
              alt={article.coverAlt ?? ''}
              decoding="async"
              fetchPriority="high"
            />
          </picture>
        </figure>
      )}

      <div className="v2-art-body">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h1: ({ node, children, ...props }) => {
              void node;
              return <h2 {...props}>{children}</h2>;
            },
            a: ({ node, href, children, ...props }) => {
              void node;
              const safeHref = typeof href === 'string' ? href : '';
              if (/^https?:\/\//i.test(safeHref)) {
                return (
                  <a {...props} href={safeHref} target="_blank" rel="noopener">
                    {children}
                  </a>
                );
              }
              if (safeHref.startsWith('/')) {
                return (
                  <Link href={safeHref}>
                    {children}
                  </Link>
                );
              }
              return (
                <a {...props} href={safeHref}>
                  {children}
                </a>
              );
            },
            img: ({ node, src, alt, ...props }) => {
              void node;
              const imgSrc = typeof src === 'string' ? src : '';
              const webpSrc = imgSrc ? toWebpSrc(imgSrc) : null;
              return (
                <picture>
                  {webpSrc && <source srcSet={webpSrc} type="image/webp" />}
                  <img
                    {...props}
                    src={imgSrc}
                    alt={typeof alt === 'string' ? alt : ''}
                    loading="lazy"
                    decoding="async"
                  />
                </picture>
              );
            },
            table: ({ node, children, ...props }) => {
              void node;
              return (
                <div
                  className="v2-art-table"
                  role="region"
                  aria-label="Table, scrolls sideways"
                  tabIndex={0}
                >
                  <table {...props}>{children}</table>
                </div>
              );
            },
            pre: ({ node, children, ...props }) => {
              void node;
              return (
                <pre tabIndex={0} {...props}>
                  {children}
                </pre>
              );
            },
          }}
        >
          {article.content}
        </ReactMarkdown>
      </div>

      {article.linkedinUrl && (
        <p className="v2-art-source">
          <a href={article.linkedinUrl} target="_blank" rel="noopener">
            Read the LinkedIn version
          </a>
        </p>
      )}
    </article>
  );
}
