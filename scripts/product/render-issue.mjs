#!/usr/bin/env node
// Renders a backlog story as a Linear user-story description (markdown).
// Usage: node scripts/product/render-issue.mjs US-009 [--json]
import { stories, milestones } from '../../docs/product/backlog.mjs';

const REPO = 'https://github.com/neobenjax/benjamin-sanchez-zebadua/blob/version2';

export function renderIssue(s) {
  const m = milestones.find((x) => x.id === s.m);
  const ac = s.ac.map((c, i) => `**AC-${i + 1}**\n- **Given** ${c[0]}\n- **When** ${c[1]}\n- **Then** ${c[2]}`).join('\n\n');
  return `## User story
As ${s.asA}, I want ${s.iWant}, so that ${s.soThat}.

## Description
${s.desc}

## Definition of Ready
- [ ] Spec \`specs/${s.spec}/spec.md\` reviewed; open content questions for this story answered or explicitly deferred
- [ ] Acceptance criteria below are testable and mapped to test files / pixel-gate scenario ids
- [ ] Design reference (or wireframe) exists when the story has UI
- [ ] Dependencies and inputs available (Jobber / Cody / Atlas / pos-t-er files where relevant)
- [ ] Estimated (${s.pts} pts) and sized to one PR

## Definition of Done
- [ ] Tests written first and seen failing, then passing (Vitest / Playwright / pixel-gate)
- [ ] CI green on the PR into \`version2\` (lint, typecheck, unit, build, e2e, a11y, pixel-gate)
- [ ] Only design tokens used for style; voice lint passes; no unconfirmed facts
- [ ] Reviewed by Cody (\`benjaminszaiagent\`); decision log updated if a decision was made
- [ ] Spec and docs updated; story-map card ${s.id} marked done

## Acceptance criteria
${ac}

## Test notes
${s.tests}

## Links
- Spec: [specs/${s.spec}/spec.md](${REPO}/specs/${s.spec}/spec.md)
- Story map card: \`${s.id}\` (docs/story-map/benjaminsz-v2.storymap.json)
- Milestone: ${m.name}
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const id = process.argv[2];
  const s = stories.find((x) => x.id === id);
  if (!s) { console.error('unknown story', id); process.exit(1); }
  const out = renderIssue(s);
  if (process.argv.includes('--json')) console.log(JSON.stringify({ title: `${s.id} ${s.title}`, description: out }));
  else console.log(out);
}
