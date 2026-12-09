import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ArticleView from '@/components/v2/ArticleView';
import SiteFooter from '@/components/v2/SiteFooter';
import {
  articleCanonicalPath,
  getArticle,
  listArticleSlugs,
} from '@/lib/articles';
import './article-page.css';

const SITE_NAME = 'Benjamin Sanchez Zebadua';
const FIRST_MARKDOWN_IMAGE = /!\[([^\]]*)\]\(([^)\s]+)\)/;

export const dynamicParams = false;

export async function generateStaticParams() {
  return listArticleSlugs().map((slug) => ({ slug }));
}

function resolveSocialImage(
  article: NonNullable<ReturnType<typeof getArticle>>,
): { url: string; alt?: string; width?: number; height?: number } | null {
  if (article.coverImage) {
    return article.coverAlt
      ? { url: article.coverImage, alt: article.coverAlt }
      : { url: article.coverImage };
  }

  const match = FIRST_MARKDOWN_IMAGE.exec(article.content);
  if (!match) return null;

  const alt = match[1].trim();
  const src = match[2].trim();
  if (!src.startsWith('/images/') || src.includes('..') || src.includes('://') || /licdn/i.test(src)) {
    return null;
  }

  return alt ? { url: src, alt } : { url: src };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticle(slug);

  if (!article) {
    return {
      title: `Article not found | ${SITE_NAME}`,
      robots: { index: false, follow: false },
    };
  }

  const description = article.description || article.summary;
  const canonical = articleCanonicalPath(slug);
  const articleImage = resolveSocialImage(article);
  const ogImages = articleImage
    ? [articleImage]
    : [{ url: `${canonical}/opengraph-image`, width: 1200, height: 630, alt: article.title }];
  const twitterImages = articleImage
    ? [articleImage.url]
    : [`${canonical}/twitter-image`];

  return {
    title: `${article.title} | ${SITE_NAME}`,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      type: 'article',
      url: canonical,
      title: article.title,
      description,
      siteName: SITE_NAME,
      locale: 'en_CA',
      publishedTime: article.date,
      authors: [article.author ?? SITE_NAME],
      images: ogImages,
    },
    twitter: {
      card: 'summary_large_image',
      title: article.title,
      description,
      images: twitterImages,
    },
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getArticle(slug);

  if (!article) {
    notFound();
  }

  return (
    <>
      <main id="main-content" className="v2 v2-wrap v2-page">
        <ArticleView article={article} />
      </main>
      <SiteFooter />
    </>
  );
}
