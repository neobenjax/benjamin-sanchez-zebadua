# Tasks: Projects index page (SIDE-50)

Scope: User Story 1 (US-014, `/projects`) only. User Story 2 (US-015, `/projects/[slug]`) is tracked in SIDE-51.

Order: every `test` task before the `impl` task it covers.

- [x] **T901** [test] `src/test/v2/projectsGroups.test.ts`: unit tests for `projectGroupId` status mapping and `groupProjects` ordering, immutability, empty-group omission, `'Archived'` fixture, and `TOP_PROJECTS` grouping (D-045).
- [x] **T902** [test] `src/test/v2/projectsPage.test.tsx` (`us-014-ac1`): RTL + vitest-axe tests for `/projects` in non-production and production (`VERCEL_ENV=production`), checking group sections, heading hierarchy, safe external links, draft visibility, copy lint, and zero axe violations.
- [x] **T903** [test] `e2e/projects.spec.ts`: Playwright e2e test for `/projects` verifying h1, group h2 headings, all six project rows, Active section placement, GitHub links, and zero horizontal overflow at 390x844.
- [x] **T904** [impl] `src/data/projects.ts` and `src/lib/projects.ts`: add `'Archived'` to `Project['status']` and implement `projectGroupId` and `groupProjects` (D-045).
- [x] **T905** [impl] `src/app/projects/page.tsx` and `src/app/v2.css`: replace the M1 placeholder with status-grouped project sections and minimal token-only group CSS rules.
- [x] **T906** [impl] `pixel-gate/pixel-gate.config.json` and `docs/decision-log.md`: register non-blocking `/projects` route and record D-045.
