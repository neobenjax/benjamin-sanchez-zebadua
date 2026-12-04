import Image from 'next/image';

/** About / off the clock (t14u): the idea is ACTIVE. Abstract art only, no likeness. */
export const ACTIVE = [
  { src: '/art/mood-snow.webp', label: 'Snowboarding', hud: 'snow' },
  { src: '/art/mood-fpv.webp', label: 'FPV drones', hud: 'air' },
  { src: '/art/mood-cycling.webp', label: 'Cycling', hud: 'road' },
  { src: '/art/mood-kayak.webp', label: 'Kayaking', hud: 'water' },
  { src: '/art/mood-gamer.webp', label: 'Story, rhythm and competitive games', hud: 'play' },
  { src: '/art/mood-pet.webp', label: 'Pets, always', hud: 'home' },
];

export default function ActiveLife() {
  return (
    <section id="active" className="v2-section" aria-labelledby="active-title">
      <div className="v2-section-head v2-reveal">
        <h2 id="active-title" className="v2-h2">Off the clock, I stay active</h2>
        <p className="v2-section-note">Snow, air, road and water. Then games, and time with pets.</p>
      </div>
      <div className="v2-active">
        {ACTIVE.map((a) => (
          <figure key={a.src} className="v2-active-item v2-reveal v2-art">
            <span className="v2-art-frame"><Image src={a.src} alt="" width={1264} height={848} loading="eager" sizes="(min-width: 1024px) 30vw, 50vw" /></span>
            <figcaption><span className="v2-hud-tag">{a.hud}</span>{a.label}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
