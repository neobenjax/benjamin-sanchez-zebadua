# Implementation plan: Feeling Lucky re-rolls palette and type (SIDE-43)

**Spec**: [spec.md](./spec.md) | **Tasks**: [tasks.md](./tasks.md) | **Date**: 2026-12-04 | **Author of code**: Cody (`benjaminszaiagent`)

**Stack**: Next.js 16 App Router, React 19, TypeScript 5, Tailwind v4 + `src/app/v2.css` (tokens only), Vitest 4 + RTL + vitest-axe, Playwright 1.65.1, pixel-perfect-gate v0.1.0 @ 8ccb3e1 (Chromium 1.65.1, Linux CI).
**Reference implementation**: local branch `feat/m1-front-page` on the box (not pushed; Fatha's design reference). Handoff: `/workspace/bsz-v2/handoff/m1-frontpage.md`.
**Constitution gates**: I test-first, II pixel-gate on Linux, III tokens only, V anti-slop + plain voice, VI honest content, VII a11y/perf budgets.

## Approach

Test-first. Each task marked `test` is written and seen failing before its `impl` task. The reference implementation shows one way to pass the tests; Cody may change the code, not the acceptance tests, without a decision-log entry.

## Files

- `src/lib/feelingLucky.ts` (`pickLucky`, `runWithWipe`) and `feelingLucky()` in ThemeContext.
- Wipe CSS: `html[data-transition="wipe"]::view-transition-new(root)` clip-path inset animation, `--dur-wipe: 620ms`.
- Store lucky results in sessionStorage; on load prefer sessionStorage > localStorage > file theme. Add "Back to default" in the personalizer.

## Verification

- `pnpm ci:quality` (lint 0 errors, lint:css, lint:docs, typecheck, Vitest)
- `pnpm build && pnpm test:e2e`
- `pnpm pixel-gate` against `next start` on :3311 (see the handoff for the config)
