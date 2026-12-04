# Tasks: Foundations and guardrails

Tests before implementation in each phase. [x] = done in the foundations PR.

## Phase 1: Lint baseline (US-002)
- [x] T001 Run `pnpm lint` and record the 21 errors (red).
- [x] T002 Fix errors without behaviour change; `pnpm test` still 41/41 (green).

## Phase 2: Process and docs (US-003)
- [x] T010 `specify init --here --integration agy`.
- [x] T011 Write the constitution.
- [x] T012 Backlog integrity tests (`scripts/product/backlog.test.mjs`) (red until backlog + specs exist).
- [x] T013 Backlog source, story-map generator, issue renderer; generate specs 001..015 (green).
- [x] T014 docs/ layout, decision log, agents/ context.

## Phase 3: CI (US-001)
- [x] T020 e2e smoke + a11y ratchet spec (red on v1 without baseline).
- [x] T021 a11y baseline measured (green).
- [x] T022 pixel-gate runner + config; baseline report on v1.
- [x] T023 `.github/workflows/ci.yml` with quality, build, e2e, pixel-gate jobs.
- [ ] T024 Verify on the PR: all jobs report; seeded-failure check by the reviewer (optional).

## Phase 4: Deterministic mode and references (US-004), next PR
- [ ] T030 Unit test for `usePixelGateMode()` (red).
- [ ] T031 Implement `?pg=1` / `NEXT_PUBLIC_PIXEL_GATE=1`: freeze console, hide Feeling Lucky, lock default theme, skip analytics.
- [ ] T032 Capture references on Linux CI (workflow_dispatch job) and commit.
- [ ] T033 Flip `PIXEL_GATE_BLOCKING` to `'1'`.

## Phase 5: Tokens v2 groundwork (US-005), next PR
- [ ] T040 Transpiler tests for typography/motion variables and legacy aliases (red).
- [ ] T041 Implement token layer + `@theme inline` (green).
- [ ] T042 Lint check for raw colour literals in components (red on v1 components, ratchet).

## Addendum: SIDE-40 Deterministic pixel-gate mode and first references

- [x] **T401** [test] `src/test/v2/pgFlag.test.ts`: the inline head script sets `document.documentElement.dataset.pg = "1"` only when `?pg=1` is in the query (us-004-ac1).
- [x] **T402** [impl] Add the inline script to `src/app/layout.tsx` and the `html[data-pg="1"]` rules (no animation/transition, caret hidden) to `src/app/v2.css`.
- [x] **T403** [impl] Gate config: update `pixel-gate/pixel-gate.config.json` with `"fullPage": true`, global `"maxDiff": 0.08`, blocking captures `home`, `home-fold` (`"fullPage": false`) and `home-footer` (`"selector": "footer"`) on `/?pg=1`, and other routes `"blocking": false`.
- [x] **T404** [impl] Commit references for `home`, `home-fold` and `home-footer` (desktop and mobile) from the CI artifact of the pinned Linux job, with provenance in `docs/qa/pixel-gate-references.md`.
- [x] **T405** [impl] `scripts/pixel-gate/run.mjs`: pass `--full-page`, use `route.path` verbatim, honour per-route `"blocking"`, `fullPage`, `selector` and `maxDiff`, treat `null` / missing `passed` and a blocking route with a missing reference as infra exit 2, and enforce `PIXEL_GATE_TIMEOUT_MS`.
- [x] **T406** [ci] `.github/workflows/ci.yml`: set `PIXEL_GATE_BLOCKING: '1'`, label the job `pixel-perfect-gate (Linux, pinned; home blocking)`, and add `timeout-minutes` on every job and the Run gates step.
- [x] **T407** [verify] Run the gate twice in CI on the same commit: mismatchPct between the runs = 0 (us-004-ac1). Verified by reviewer re-running CI on `db0f592`: identical numbers and pixel-identical `actual.png`.
