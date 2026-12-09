# Implementation plan: Experience timeline (SIDE-55)

**Spec**: [spec.md](./spec.md) | **Tasks**: [tasks.md](./tasks.md) | **Date**: 2026-12-08 | **Author of code**: Benjamin (`neobenjax`)

**Scope**: User Story 1 (US-019, `/experience`, FR-001 through FR-005). Decision recorded as D-056.

**Stack**: Next.js 16 App Router, React 19, TypeScript 5, Zod 4, `yaml`, `src/app/experience/experience.css` (tokens only), Vitest 4 + RTL + vitest-axe, Playwright 1.65.1, pixel-perfect-gate (Linux CI).
**Constitution gates**: I test-first, II pixel-gate on Linux, III tokens only, IV platform first, V anti-slop + plain voice, VI honest content, VII a11y/perf budgets.

## Approach

Test-first (us-019-ac1, us-019-ac2, us-019-ac3). Every `test` task is written before its `impl` task. `content/experience/experience.yaml` is the single source of truth, parsed and validated at build time by Zod (`src/lib/experience/schema.ts`) and pure rule checks R1 to R8 (`src/lib/experience/rules.ts`). `src/lib/experience/load.ts` sorts roles, formats dates without en dashes, filters `confirm: false` items everywhere except `NODE_ENV === 'development'`, and builds the view model for `ExperienceTimeline.tsx`. The page is a static server component using native `<details>` for drill-down and progressive-enhancement CSS scroll-driven Story Mode rail (`@supports` + `prefers-reduced-motion: no-preference`).

## Files

- `src/lib/experience/schema.ts`: strict Zod v4 schema and exported types (`ExperienceFileSchema`, `ExperienceFile`, `ExperienceRole`, `ExperienceAchievement`, `ExperienceActing`, `ExperienceLink`, `ExperienceLanguage`).
- `src/lib/experience/rules.ts`: pure `validateExperienceRules` enforcing R1 to R8 (`"Product Manager"` ban, BBVA and CanData exact titles, AI tool allowlist, French level, confirmed-number source requirement, voice lint, unique ids and date ordering).
- `src/lib/experience/load.ts`: `ExperienceValidationError`, `parseExperience`, `loadExperience`, `showUnconfirmed`, `sortRoles`, `formatRoleDates`, `formatActingDates`, `buildTimeline`.
- `src/components/v2/ExperienceTimeline.tsx`: server-safe presentational component rendering `<ol className="v2-xp">`, 7-second scan, native `<details className="v2-xp-more">`, and languages line.
- `src/app/experience/page.tsx` and `src/app/experience/experience.css`: replace the M1 placeholder with the timeline page, metadata, and token-only CSS with progressive-enhancement Story Mode rail.
- `content/experience/experience.yaml`: draft data only (CanData-MCP, BBVA, Lambton College PG, all `confirm: false`, so production shows the empty state) until Benjamin's confirmed experience replaces the file.
- `pixel-gate/pixel-gate.config.json`: add report-only `experience` route (`/experience?pg=1`, `blocking: false`, `maxDiff: 0.5`), no reference images.
- `docs/decision-log.md` (D-056), `docs/content/open-questions.md` (Q-D0 to Q-D7), `docs/content/sources.md`.
- Tests: `src/test/v2/experienceSchema.test.ts`, `src/test/v2/experienceRules.test.ts`, `src/test/v2/experienceLoad.test.ts`, `src/test/v2/experienceTimeline.test.tsx`, `src/test/v2/experienceData.test.ts`, `src/test/v2/pages.test.tsx`, `e2e/experience.spec.ts`, `scripts/pixel-gate/config.test.mjs`.

## Verification

- `pnpm exec vitest run`
- `pnpm lint`, `pnpm lint:css`, `pnpm lint:docs`, `pnpm typecheck`
- `pnpm build` and `pnpm test:e2e -- e2e/experience.spec.ts e2e/pages.spec.ts e2e/smoke.spec.ts --project=chromium`
- Build failure check for AC-2 (`us-019-ac2`) with temporary `"Product Manager"` in `content/experience/experience.yaml`, then restore.
