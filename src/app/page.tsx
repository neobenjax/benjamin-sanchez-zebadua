import type { Metadata } from 'next';
import Hero from '@/components/v2/Hero';
import BuildConsole from '@/components/v2/BuildConsole';
import ProjectIndex from '@/components/v2/ProjectIndex';
import ActiveLife from '@/components/v2/ActiveLife';
import LatestWriting from '@/components/v2/LatestWriting';
import SiteFooter from '@/components/v2/SiteFooter';
import PersonJsonLd from '@/components/v2/PersonJsonLd';
import { SITE } from '@/data/site';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  path: '/',
  title: `${SITE.name} | ${SITE.role}`,
  description: SITE.support,
});

export default function Home() {
  return (
    <>
      <PersonJsonLd />
      <main id="main-content" className="v2 v2-wrap">
        <Hero />
        <BuildConsole />
        <ProjectIndex />
        <LatestWriting />
        <ActiveLife />
      </main>
      <SiteFooter />
    </>
  );
}
