import Image from 'next/image';
import { SITE } from '@/data/site';
import { isCvReady, type CvConfig } from '@/lib/cv';
import CvDownloadButton from '@/components/CvDownloadButton';
import BootSequence from './BootSequence';
import ContactMailLink from '@/components/ContactMailLink';

/** Hero (SIDE-45, Story Mode). Headline: Jobber value-prop v2 #1. */
export default function Hero({ cv = SITE.cv }: { cv?: CvConfig }) {
  const [first, ...rest] = SITE.headline.split('. ');
  return (
    <section className="v2-hero" aria-labelledby="hero-title">
      <div className="v2-hud-line">
        <span aria-hidden="true">01</span>
        <span>Developer, Product Owner, now AI agents</span>
        <BootSequence />
      </div>
      <h1 id="hero-title" className="v2-display" tabIndex={-1}>
        <span className="v2-h1-a">{first}.</span>{' '}
        <span className="v2-h1-b">{rest.join('. ')}</span>
      </h1>
      <div className="v2-hero-body">
        <p className="v2-hero-support">{SITE.support}</p>
        <div className="v2-cta-row">
          <ContactMailLink className="v2-cta v2-cta-primary">Email me</ContactMailLink>
          <a className="v2-cta" href={SITE.linkedin} rel="me noopener" target="_blank">LinkedIn</a>
          {isCvReady(cv) ? (
            <CvDownloadButton className="v2-cta">Download CV</CvDownloadButton>
          ) : null}
        </div>
      </div>
      <figure className="v2-plate v2-art v2-hud">
        <span className="v2-art-frame"><Image src="/art/mood-code.webp" alt="" width={1264} height={848} priority sizes="(min-width: 1024px) 45vw, 100vw" /></span>
        <figcaption><span>fig. 01</span><span>problem, then build</span></figcaption>
      </figure>
    </section>
  );
}
