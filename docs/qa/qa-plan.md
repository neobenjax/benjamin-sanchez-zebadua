# QA plan

## Test pyramid

| Level | Tool | What | Where |
|---|---|---|---|
| Unit / component | Vitest 4 + RTL + vitest-axe (jsdom) | Parsers, token math, loaders, schemas, components, a11y of components | `src/**/*.test.ts(x)`, `scripts/**/*.test.mjs` |
| E2E | Playwright 1.65.1 + @axe-core/playwright on `next start` | Routes, navigation, theme flows, a11y ratchet | `e2e/` |
| Visual / layout / interaction | pixel-perfect-gate v0.1.0 (Chromium 1.65.1, Linux) | Gate 1 layout/runtime, Gate 2 pixel diff vs references, Gate 3 static audit and scenarios | `pixel-gate/` |
| Performance | Lighthouse CI + first-load JS budget | Two-tier mobile budgets and JS cap (D-063) | [lighthouserc.json](../../lighthouserc.json), [performance-budgets.md](performance-budgets.md) |
| Content | copy lint + schema tests (M1) | Banned words, em dashes, draft exclusion, Jobber/Atlas rules | `scripts/content/` (M1) |

## TDD loop for agents

1. Turn each Given/When/Then into a failing test (unit, e2e, or a pixel-gate `acceptance.md` heading + `scenarios.json` entry with the same id).
2. Implement until green locally: `pnpm ci:quality`, `pnpm build && pnpm test:e2e`, `pnpm pixel-gate`.
3. pixel-gate loop: `--run-id <id> --iteration 1..5` (cap 5); stop on `loop.continue: false`; revert to `loop.best` on regression; emit a Playwright spec once green.
4. Open the PR into `version2`; CI must be green before review.

## Baselines (2026-12-04)

- Unit: 11 files, 73 tests pass (41 existing + 32 backlog integrity).
- E2E: 12 pass (3 routes x 2 viewports x 2 checks) with the a11y ratchet in `e2e/a11y-baseline.json`.
- pixel-gate: v1 fails Gate 1 on every route (report-only, D-011). Details: [pixel-gate-baseline-2026-12-04.md](pixel-gate-baseline-2026-12-04.md).

## Ratchet targets

- `e2e/a11y-baseline.json` must be `{}` by the end of M1.
- `PIXEL_GATE_BLOCKING` flips to `1` in US-004.
- ESLint warnings (26) reduced to 0 by M5.
