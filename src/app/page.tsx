import Hero from '@/components/v2/Hero';
import BuildConsole from '@/components/v2/BuildConsole';
import ProjectIndex from '@/components/v2/ProjectIndex';
import ActiveLife from '@/components/v2/ActiveLife';
import LatestWriting from '@/components/v2/LatestWriting';
import SiteFooter from '@/components/v2/SiteFooter';

export default function Home() {
  return (
    <>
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
