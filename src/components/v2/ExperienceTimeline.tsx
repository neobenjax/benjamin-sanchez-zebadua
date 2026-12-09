import { Fragment } from 'react';
import type { TimelineRoleView } from '@/lib/experience/load';
import type { ExperienceLanguage } from '@/lib/experience/schema';

export interface ExperienceTimelineProps {
  roles: TimelineRoleView[];
  languages?: ExperienceLanguage[];
}

function LanguagesLine({ languages }: { languages: ExperienceLanguage[] }) {
  if (languages.length === 0) return null;
  return (
    <p className="v2-xp-languages">
      {'Languages: '}
      {languages.map((lang, idx) => (
        <Fragment key={`${lang.name}-${idx}`}>
          {idx > 0 && ', '}
          {`${lang.name} (${lang.level})`}
          {lang.confirm === false && (
            <>
              <span aria-hidden="true"> / </span>
              <span className="v2-draft">Not confirmed yet</span>
            </>
          )}
        </Fragment>
      ))}
    </p>
  );
}

export default function ExperienceTimeline({ roles, languages = [] }: ExperienceTimelineProps) {
  if (roles.length === 0) {
    return (
      <>
        <p className="v2-xp-empty">No roles to show yet.</p>
        <LanguagesLine languages={languages} />
      </>
    );
  }

  return (
    <div className="v2-xp-wrap">
      <ol className="v2-xp">
        {roles.map((role) => {
          const place = role.location ? `${role.company}, ${role.location}` : role.company;
          return (
            <li key={role.id} className="v2-xp-item" data-testid={`xp-role-${role.id}`}>
              <h2 className="v2-xp-title">{role.title}</h2>
              <p className="v2-xp-meta">
                <span>{place}</span>
                <span aria-hidden="true"> / </span>
                <span>{role.dateRange}</span>
                {role.natureLabel && (
                  <>
                    <span aria-hidden="true"> / </span>
                    <span>{role.natureLabel}</span>
                  </>
                )}
                {!role.confirmed && (
                  <>
                    <span aria-hidden="true"> / </span>
                    <span className="v2-draft">Not confirmed yet</span>
                  </>
                )}
              </p>
              {role.leadResult && <p className="v2-xp-result">{role.leadResult.text}</p>}
              {role.hasDetails && (
                <details className="v2-xp-more">
                  <summary>
                    More about {role.title} at {role.company}
                  </summary>
                  <div className="v2-xp-more-body">
                    {role.summary && <p className="v2-xp-summary">{role.summary}</p>}
                    {role.acting.length > 0 && (
                      <ul className="v2-xp-acting">
                        {role.acting.map((act, idx) => (
                          <li key={idx}>
                            {act.label}, {act.dateRange}
                          </li>
                        ))}
                      </ul>
                    )}
                    {role.remainingAchievements.length > 0 && (
                      <ul className="v2-xp-achievements">
                        {role.remainingAchievements.map((ach, idx) => (
                          <li key={idx}>
                            {ach.text}
                            {!ach.confirmed && <span className="v2-draft"> Not confirmed yet</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                    {role.skills.length > 0 && (
                      <p className="v2-xp-skills">Skills: {role.skills.join(', ')}</p>
                    )}
                    {role.links.length > 0 && (
                      <ul className="v2-xp-links">
                        {role.links.map((link) => (
                          <li key={link.href}>
                            <a href={link.href} target="_blank" rel="noopener" className="v2-link">
                              {link.label}
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </details>
              )}
            </li>
          );
        })}
      </ol>
      <LanguagesLine languages={languages} />
    </div>
  );
}
