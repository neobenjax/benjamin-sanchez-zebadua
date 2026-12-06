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
