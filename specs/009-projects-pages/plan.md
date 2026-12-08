# Implementation plan: Projects index page (SIDE-50)

**Spec**: [spec.md](./spec.md) | **Tasks**: [tasks.md](./tasks.md) | **Date**: 2026-12-05 | **Author of code**: Benjamin (`neobenjax`)

**Scope**: User Story 1 (US-014, `/projects` index page) only. User Story 2 (US-015, `/projects/[slug]` README pages via the transpiler) is tracked separately in SIDE-51.

**Stack**: Next.js 16 App Router, React 19, TypeScript 5, Tailwind v4 + `src/app/v2.css` (tokens only), Vitest 4 + RTL + vitest-axe, Playwright 1.65.1, pixel-perfect-gate (Linux CI).
**Constitution gates**: I test-first, II pixel-gate on Linux, III tokens only, V anti-slop + plain voice, VI honest content, VII a11y/perf budgets.

## Approach

Test-first. Every `test` task is written and seen failing before its `impl` task. Pure grouping helpers live in `src/lib/projects.ts` (D-045) so `/projects` renders curated `TOP_PROJECTS` grouped by status (`active`, `in-progress`, `archived`, omitting empty groups) without fetching external data or adding new projects.

## Files

- `src/data/projects.ts`: add `'Archived'` to the `Project['status']` union type, and an optional `summary` field (type only, not rendered) that SIDE-51 can use for a site-side summary when a repo README is thin.
- `src/lib/projects.ts`: export `ProjectGroupId`, `ProjectGroup`, `projectGroupId`, and `groupProjects`.
- `src/app/projects/page.tsx`: replace the M1 placeholder with grouped sections (`h1` > `h2` > `h3`), preserving metadata, `visibleWhy`, and external links.
- `src/app/v2.css`: add token-only rules for `.v2-project-group` and `.v2-project-group-title`.
- `pixel-gate/pixel-gate.config.json`: add non-blocking `/projects` route. `scripts/pixel-gate/config.test.mjs` still requires every smoke route to be gated and now also requires every gated route to be covered by an e2e spec (smoke or `e2e/pages.spec.ts`).
- `src/test/v2/projectsGroups.test.ts`, `src/test/v2/projectsPage.test.tsx`, `e2e/projects.spec.ts`.

## Verification

- `pnpm lint`, `pnpm lint:css`, `pnpm lint:docs`, `pnpm typecheck`, `pnpm test`
- `pnpm build && pnpm test:e2e -- e2e/projects.spec.ts e2e/pages.spec.ts`

---

## SIDE-51: Project page from the repo README via the transpiler (US-015)

**Scope**: User Story 2 (US-015, `/projects/[slug]`, FR-002 through FR-005). Decision recorded as D-053 (D-046 to D-052 are held by SIDE-52 and other M2 PRs).

### README-or-override rule (D-053)

- Each project with a public GitHub repo gets a committed snapshot under `content/projects/<slug>/README.md` and `content/projects/<slug>/meta.json` (`repo`, `branch`, `sha`, `fetchedAt`), refreshed manually with `pnpm sync:readmes`. `mindbubble` has no repo and gets no page (Q-04).
- An optional site-side `content/projects/<slug>/override.md` replaces `README.md` when the repo README is not suitable to port directly. It requires frontmatter `reason` (string) and `basedOn` (commit sha string) and is written only from facts the repo supports. Missing required frontmatter throws at build and test time.
- Pages read committed files only and never fetch from the network at build or render time.
- The transpiler (`src/lib/readme.ts`) runs `remark-parse -> remark-gfm -> remark-rehype -> rehype-raw -> URL rewriting and filters -> rehype-sanitize -> Shiki CSS-variables highlighting -> rehype-stringify`. Relative images resolve to `raw.githubusercontent.com`, relative and fragment links resolve to `github.com/.../blob/...`, unsafe HTML/schemes are stripped, licence sections and `img.shields.io` badges are dropped, `vercel.app` links are unwrapped, and headings are demoted so the page owns the sole `h1`.
- Overrides today: `eval-tools-for-agents` (the root README is written for agents and contributors: milestone status and the contract each change must keep) and `nudgenode` (the README has health statistics and research claims the repo does not source, and lists iOS and Kotlin Multiplatform while the code is Android only). `candata-mcp`, `companion` and `skills` use their README. Each override records its reason and the commit it was written from.
- The unused optional `summary` field on `Project` in `src/data/projects.ts` is removed because `override.md` replaces it.

### Files (SIDE-51)

- `scripts/projects/sync-readmes.mjs` and `scripts/projects/sync-readmes.test.mjs`
- `content/projects/<slug>/{README.md,meta.json}` for the five GitHub-backed projects
- `src/lib/readme.ts` and `src/test/v2/readme.test.ts`
- `src/lib/projectContent.ts` and `src/test/v2/projectContent.test.ts`
- `src/app/projects/[slug]/page.tsx`, `src/app/projects/[slug]/project.css`, and `src/test/v2/projectPage.test.tsx`
- `src/app/projects/page.tsx` and `src/test/v2/projectsPage.test.tsx` (Project notes links for page-backed projects)
- `content/projects/{eval-tools-for-agents,nudgenode}/override.md`
- `e2e/project-page.spec.ts`, `pixel-gate/pixel-gate.config.json`, `scripts/pixel-gate/config.test.mjs`, and `docs/decision-log.md` (D-053)
