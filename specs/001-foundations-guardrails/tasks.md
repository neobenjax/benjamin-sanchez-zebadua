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
