import type { CSSProperties } from 'react';
import { CONSOLE_LINES } from '@/data/console';

/** SIDE-46: a real build log. Every line is real activity and links to its source. */
export default function BuildConsole() {
  return (
    <section className="v2-section" aria-labelledby="console-title">
      <div className="v2-section-head v2-reveal">
        <h2 id="console-title" className="v2-h2">What I am building now</h2>
        <p className="v2-section-note">From GitHub, newest first</p>
      </div>
      <div className="v2-console v2-reveal" role="region" aria-label="Build log">
        <div className="v2-console-bar">
          <span>~/neobenjax $ tail build.log</span>
        </div>
        <ol>
          {CONSOLE_LINES.map((l, i) => (
            <li key={l.text} style={{ '--i': i } as CSSProperties}>
              <span className="v2-tag" data-kind={l.kind}>[{l.kind}]</span>
              <span className="v2-line-body">
                <span className="v2-repo">{l.repo} › </span>
                <a href={l.source} target="_blank" rel="noopener">{l.text}</a>
                {i === CONSOLE_LINES.length - 1 && <span className="v2-caret" aria-hidden="true" />}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
