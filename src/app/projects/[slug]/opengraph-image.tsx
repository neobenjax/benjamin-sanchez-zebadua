import { SITE } from '@/data/site';
import { TOP_PROJECTS } from '@/data/projects';
import { listProjectPageSlugs } from '@/lib/projectContent';
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from '@/lib/og';

export const alt = `Project | ${SITE.name}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams(): Array<{ slug: string }> {
  return listProjectPageSlugs().map((slug) => ({ slug }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = TOP_PROJECTS.find((p) => p.id === slug);

  return renderOgImage({
    kicker: 'Projects',
    title: project?.name ?? SITE.name,
  });
}
