import { SITE } from '@/data/site';
import { getArticle, listArticleSlugs } from '@/lib/articles';
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from '@/lib/og';

export const alt = `Article | ${SITE.name}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams(): Array<{ slug: string }> {
  return listArticleSlugs().map((slug) => ({ slug }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getArticle(slug);

  return renderOgImage({
    kicker: 'Articles',
    title: article?.title ?? SITE.name,
  });
}
