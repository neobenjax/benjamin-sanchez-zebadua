import Image from 'next/image';
import { LATEST_POSTS } from '@/data/posts';

/** SIDE-48: latest 3 posts. No dates, no counts. Links go to LinkedIn until articles live here. */
export default function LatestWriting() {
  return (
    <section id="writing" className="v2-section" aria-labelledby="writing-title">
      <div className="v2-section-head v2-reveal">
        <h2 id="writing-title" className="v2-h2">Writing</h2>
        <p className="v2-section-note">Latest from LinkedIn</p>
      </div>
      <div className="v2-posts">
        {LATEST_POSTS.map((p) => (
          <article key={p.id} className="v2-post v2-reveal">
            {p.image && (
              <div className="v2-post-frame">
              <Image className="v2-post-img" src={p.image.src} alt={p.image.alt} width={960} height={600} loading="eager" sizes="(min-width: 1024px) 30vw, 100vw" />
              </div>
            )}
            <h3>{p.title}</h3>
            <p>{p.excerpt}</p>
            <a className="v2-link" href={p.url} target="_blank" rel="noopener" aria-label={`Read on LinkedIn: ${p.title}`}>
              Read on LinkedIn
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
