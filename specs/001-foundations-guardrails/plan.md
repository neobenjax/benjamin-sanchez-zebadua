# Implementation Plan: Foundations and guardrails

**Branch**: `feat/m0-foundations` | **Spec**: [spec.md](spec.md) | **Milestone**: M0

## Summary

Create the integration branch, the delivery guardrails (CI, a11y ratchet, pixel-gate wiring), the Spec Kit process (constitution, specs for the whole product) and the docs layout, and fix the lint baseline, without changing site behaviour.

## Technical context

Next.js 16.2.3, React 19.2.4, TS 5, Tailwind 4, pnpm 10.34.6, Node 22 in CI. Vitest 4, Playwright 1.65.1 (site e2e), pixel-perfect-gate 0.1.0 with Playwright 1.65.1 (separate checkout, pinned SHA).

## Constitution check

| Principle | How this plan complies |
|---|---|
| I Test-first | Backlog/story-map integrity tests written with the generator; e2e smoke + a11y ratchet; CI is the test for itself (seeded failure check in review). |
| II pixel-gate Linux | Pinned job on ubuntu-latest against next start; report-only with documented flip (D-011). |
| III Tokens only | No UI changes in M0. |
| IV Platform first | n/a (no UI). |
| V Anti-slop | Encoded in the constitution and specs. |
| VI Honest content | Raw inputs kept out of the repo; rules in docs/content. |
| VII Budgets | Written; Lighthouse CI scheduled for M5. |

## Structure added

```
.github/workflows/ci.yml, .github/pull_request_template.md
.specify/ (Spec Kit 1.4.7, agy integration), .agents/skills/speckit-*
specs/001..015/spec.md
docs/ (README, decision-log, business-analysis, product/backlog.mjs, story-map, architecture + ADRs, design, content, qa, devops, process, research)
agents/ (README, context, memory, skills)
e2e/ (smoke.spec.ts, a11y-baseline.json), playwright.config.ts
pixel-gate/ (pixel-gate.config.json, references/)
scripts/pixel-gate/run.mjs, scripts/product/{build-storymap,render-issue}.mjs + test
```

## Phase plan

1. Lint baseline (US-002).
2. Spec Kit init + constitution + specs + docs (US-003).
3. CI + e2e + pixel-gate runner (US-001).
4. Story map + Linear (US-003 support).
5. Deterministic mode + first references (US-004) and tokens v2 (US-005) follow in their own PRs.

---

## Addendum: implementation plan: Deterministic pixel-gate mode and first references (SIDE-40)

**Spec**: [spec.md](./spec.md) | **Tasks**: [tasks.md](./tasks.md) | **Date**: 2026-12-04 | **Author of code**: `neobenjax` (Benjamin), reviewed by `benjaminszaiagent` (Cody)

**Stack**: Next.js 16 App Router, React 19, TypeScript 5, Tailwind v4 + `src/app/v2.css` (tokens only), Vitest 4 + RTL + vitest-axe, Playwright 1.65.1 (site e2e and pixel-perfect-gate v0.1.0 @ 8ccb3e1, Chromium 1.65.1, Linux CI).
**Constitution gates**: I test-first, II pixel-gate on Linux, III tokens only, V anti-slop + plain voice, VI honest content, VII a11y/perf budgets.

### Approach

Test-first. Each task marked `test` is written and seen failing before its `impl` task.

### Files

- Inline head script in `src/app/layout.tsx` and `html[data-pg="1"]` rules (no animation/transition, caret hidden) in `src/app/v2.css` (added in PR B).
- Gate config: `pixel-gate/pixel-gate.config.json` enables `"fullPage": true` and global `"maxDiff": 0.08`, and defines three blocking captures of `/?pg=1`: `home` (full page), `home-fold` (`"fullPage": false`) and `home-footer` (`"selector": "footer"`). `/theme-personalize` and `/insights` stay `"blocking": false` with `"maxDiff": 0.5`. Route keys are only those `run.mjs` reads (id, path, blocking, fullPage, selector, maxDiff, masks).
- References live at `pixel-gate/references/<route>/<viewport>.png` for `home`, `home-fold` and `home-footer` at desktop and mobile, taken from a CI run artifact (see `docs/qa/pixel-gate-references.md`).
- `scripts/pixel-gate/run.mjs`: passes `--full-page` when `fullPage: true`, uses `route.path` verbatim (including `/?pg=1`), honours per-route `"blocking"` (labelling non-blocking routes report-only in the summary), supports per-route `fullPage`, `selector` and `maxDiff`, treats invalid reports and a blocking route with a missing reference as infra errors (exit 2), and enforces a spawn timeout via `PIXEL_GATE_TIMEOUT_MS` (CI sets 90000 ms).
- `.github/workflows/ci.yml`: sets `PIXEL_GATE_BLOCKING: '1'`, updates the `pixel-gate` job name to `pixel-perfect-gate (Linux, pinned; home blocking)`, and adds `timeout-minutes` on every job and the Run gates step.

### Verification

- `pnpm ci:quality` (lint 0 errors, lint:css, lint:docs, typecheck, Vitest)
- `pnpm build && pnpm test:e2e`
- `pnpm pixel-gate` against `next start` on `:3311`
