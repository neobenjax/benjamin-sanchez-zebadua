# Implementation plan: Design tokens v2 and personalizer typography (SIDE-41, SIDE-42)

**Spec**: [spec.md](./spec.md) | **Tasks**: [tasks.md](./tasks.md) | **Date**: 2026-12-04 | **Author of code**: `neobenjax` (Benjamin) | **Reviewer**: `benjaminszaiagent`

**Stack**: Next.js 16 App Router, React 19, TypeScript 5, Tailwind v4 + `src/app/v2.css` (tokens only), Vitest 4 + RTL + vitest-axe, Playwright 1.65.1, pixel-perfect-gate v0.1.0 @ 8ccb3e1 (Chromium 1.65.1, Linux CI).
**Reference implementation**: local branch `feat/m1-front-page` on the box (not pushed; Fatha's design reference). Handoff: `/workspace/bsz-v2/handoff/m1-frontpage.md`.
**Constitution gates**: I test-first, II pixel-gate on Linux, III tokens only, V anti-slop + plain voice, VI honest content, VII a11y/perf budgets.

## Approach

Test-first. Each task marked `test` is written and seen failing before its `impl` task. The reference implementation shows one way to pass the tests; Cody may change the code, not the acceptance tests, without a decision-log entry.

## Files

- `src/lib/tokens.ts`: `hexToOklch`, `toV2Vars`, `LEGACY_ALIAS`, `FONT_PAIRINGS`, `PRESET_TYPOGRAPHY`, `resolveTypography`, `typeScale`, `typographyVars`, `applyVars`.
- `src/app/fonts.ts` (next/font self-hosted, only the `signal` pairing preloaded; `next/font/local` since D-043) and `fontVariables` on `<html>`; drop the Inter import.
- `src/app/v2.css` `:root` SSR defaults that alias the legacy variables and define `--shadow-1..3` (FR-003); `globals.css` uses `@theme inline` for v2 colour/font tokens (FR-006), body uses `--font-body`, headings `--font-display`.
- `scripts/transpile-current-theme.mjs` exports pure `transpile(markdown)` emitting typography variables (FR-005).
- New default theme `config/themes/signal-paper.md` and `currentdesigntheme.md` (Signal Paper, light, one cobalt accent, Bricolage Grotesque / Public Sans / JetBrains Mono) + `pnpm transpile:theme`.
- `designSystemMd.ts`: `typographyComment()` / `readTypographyComment()` (`<!-- bsz:typography {...} -->`).
- Route guard in `src/app/api/theme/sync/route.ts`; ThemeContext shows `saveNotice`.
- ThemeContext: `typography`, `setTypography`, apply `toV2Vars` + `typographyVars` on every theme change; persist typography with the theme.
- ThemeTuner typography panel using `FONT_PAIRINGS` and `SCALE_RATIOS`; show `saveNotice` near the save button.

## Verification

- `pnpm ci:quality` (lint 0 errors, lint:css, lint:docs, typecheck, Vitest)
- `pnpm build && pnpm test:e2e`
- `pnpm pixel-gate` against `next start` (gated in PR B once v2 front page lands)
