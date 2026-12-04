# Implementation Plan: Foundations and guardrails

**Branch**: `feat/m0-foundations` | **Spec**: [spec.md](spec.md) | **Milestone**: M0

## Summary

Create the integration branch, the delivery guardrails (CI, a11y ratchet, pixel-gate wiring), the Spec Kit process (constitution, specs for the whole product) and the docs layout, and fix the lint baseline, without changing site behaviour.

## Technical context

Next.js 16.2.3, React 19.2.4, TS 5, Tailwind 4, pnpm 10.34.6, Node 22 in CI. Vitest 4, Playwright 1.62 (site e2e), pixel-perfect-gate 0.1.0 with Playwright 1.65.1 (separate checkout, pinned SHA).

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
