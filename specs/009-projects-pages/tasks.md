# Tasks: Projects index page (SIDE-50)

Scope: User Story 1 (US-014, `/projects`) only. User Story 2 (US-015, `/projects/[slug]`) is tracked in SIDE-51.

Order: every `test` task before the `impl` task it covers.

- [x] **T901** [test] `src/test/v2/projectsGroups.test.ts`: unit tests for `projectGroupId` status mapping and `groupProjects` ordering, immutability, empty-group omission, `'Archived'` fixture, and `TOP_PROJECTS` grouping (D-045).
- [x] **T902** [test] `src/test/v2/projectsPage.test.tsx` (`us-014-ac1`): RTL + vitest-axe tests for `/projects` in non-production and production (`VERCEL_ENV=production`), checking group sections, heading hierarchy, safe external links, draft visibility, copy lint, and zero axe violations.
- [x] **T903** [test] `e2e/projects.spec.ts`: Playwright e2e test for `/projects` verifying h1, group h2 headings, all six project rows, Active section placement, GitHub links, and zero horizontal overflow at 390x844.
- [x] **T904** [impl] `src/data/projects.ts` and `src/lib/projects.ts`: add `'Archived'` to `Project['status']` and implement `projectGroupId` and `groupProjects` (D-045).
- [x] **T905** [impl] `src/app/projects/page.tsx` and `src/app/v2.css`: replace the M1 placeholder with status-grouped project sections and minimal token-only group CSS rules.
- [x] **T906** [impl] `pixel-gate/pixel-gate.config.json` and `docs/decision-log.md`: register non-blocking `/projects` route and record D-045.

---

## SIDE-51: Project page from the repo README via the transpiler (US-015)

Order: every `test` task before the `impl` task it covers. Project pages render committed `README.md` snapshots through the sanitizing transpiler, or an optional `override.md` (`reason` + `basedOn` required) when the README is not good enough to port (D-047).

- [x] **T911** [test] `scripts/projects/sync-readmes.test.mjs`: unit tests for `parseProjectRepos` on `src/data/projects.ts`, GitHub API URL construction, optional `GITHUB_TOKEN` header handling, and preserving existing snapshots on failure.
- [x] **T912** [test] `src/test/v2/readme.test.ts` (`us-015-ac1`, `us-015-ac2`): unit tests for relative URL/image rewriting, HTML and scheme sanitization, licence section and shields badge removal, `vercel.app` link unwrapping, heading demotion, image lazy/alt attributes, Shiki CSS-variables highlighting with unknown-language fallback, and all five committed snapshots.
- [x] **T913** [test] `src/test/v2/projectContent.test.ts`: unit tests for `getProjectContent` (override priority, README fallback, missing folder/meta returning null, invalid override throwing) and `listProjectPageSlugs` on the real repo.
- [x] **T914** [test] `src/test/v2/projectPage.test.tsx` and `src/test/v2/projectsPage.test.tsx`: RTL + vitest-axe tests for `/projects/[slug]` (dev and production, static params, metadata, `notFound`) and `/projects` detail links.
- [x] **T915** [test] `e2e/project-page.spec.ts`: Playwright e2e test for `/projects/companion` (loaded raw GitHub hero image, zero severe axe issues, no mobile overflow), `/projects/eval-tools-for-agents`, 404s for `mindbubble` and unknown slugs, and index-to-detail navigation.
- [x] **T916** [impl] `scripts/projects/sync-readmes.mjs`, `package.json`, and `content/projects/<slug>/{README.md,meta.json}`: implement README sync script and capture the five project snapshots.
- [x] **T917** [impl] `src/lib/readme.ts`, `src/lib/projectContent.ts`, and `src/data/projects.ts`: implement the sanitizing README transpiler, README-or-override loader, and remove unused `Project.summary`.
- [x] **T918** [impl] `src/app/projects/[slug]/page.tsx`, `src/app/projects/[slug]/project.css`, and `src/app/projects/page.tsx`: build the static project detail route with token-only CSS and link page-backed projects from `/projects`.
- [x] **T919** [impl] `pixel-gate/pixel-gate.config.json`, `scripts/pixel-gate/config.test.mjs`, `specs/009-projects-pages/{plan,tasks}.md`, and `docs/decision-log.md`: add non-blocking `project-page` gate route, allow e2e `page.goto` route coverage, and record D-047.
- [x] **T920** [impl] `content/projects/{eval-tools-for-agents,nudgenode}/override.md`: site-side pages written from each repo's code and history (reason and commit recorded), with tests that pin which slugs use an override and lint the override copy.
