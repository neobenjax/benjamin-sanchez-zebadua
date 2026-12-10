import { TOP_PROJECTS } from '@/data/projects';
import { formatProjectUpdated, getProjectUpdated } from '@/lib/projectContent';
import { visibleWhy } from '@/lib/projects';

/** SIDE-47: editorial index, "why I built it" first. 1px rules, no cards. */
export default function ProjectIndex() {
  return (
    <section id="projects" className="v2-section" aria-labelledby="projects-title">
      <div className="v2-section-head v2-reveal">
        <h2 id="projects-title" className="v2-h2">Projects</h2>
        <p className="v2-section-note">Why I built each one</p>
      </div>
      <ol className="v2-projects">
        {TOP_PROJECTS.map((p) => {
          const whyInfo = visibleWhy(p, process.env);
          const updatedIso = getProjectUpdated(p.id);
          return (
            <li key={p.id} className="v2-project v2-reveal" data-testid={`project-${p.id}`}>
              <h3 className="v2-project-name">
                {p.href ? <a href={p.href} target="_blank" rel="noopener">{p.name}</a> : p.name}
              </h3>
              {whyInfo && <p className="v2-project-why">{whyInfo.text}</p>}
              <p className="v2-project-meta">
                <span className="v2-status" data-shipped={p.status.startsWith('Shipped')}>{p.status}</span>
                <span>{p.stack.join(', ')}</span>
                {updatedIso && <span>Updated <time dateTime={updatedIso}>{formatProjectUpdated(updatedIso)}</time></span>}
                {whyInfo?.draft && <span className="v2-draft">Why line is a draft</span>}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
