# Feature Specification: Foundations and guardrails
**Feature Branch**: `feat/001-foundations-guardrails`
**Milestone**: M0
**Created**: 2026-12-04
**Status**: Draft (foundations PR)
**Input**: Benjamin's PRD (chat t4u/t5u): work in version2, spec-driven + TDD, CI/CD guardrails so agents loop until everything passes, pixel-perfect-gate for UI, docs in the repo not the README.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - CI quality gates on every PR to version2 (US-001, Priority: P1)

As a contributing coding agent, I want every PR into version2 to run lint, typecheck, unit tests, build, e2e, a11y and pixel-perfect-gate, so that I can loop until everything passes and reviewers only see green, honest work.

GitHub Actions workflow on pull_request -> version2 with jobs: quality (lint, lint:css, typecheck, vitest), build, e2e (Playwright + axe on next start), pixel-gate (pinned eval-tools@b9370f8, bumped by D-042, Chromium 1.65.1, Linux). Optional Lighthouse CI.

**Independent Test**: CI itself is the test: a deliberately failing commit on a scratch branch must turn the check red (see docs/qa/qa-plan.md).

**Acceptance Scenarios**:
1. **Given** a PR targets version2, **When** the CI workflow runs, **Then** lint, typecheck, unit, build, e2e and pixel-gate jobs all report a status check  
   _id: `us-001-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
2. **Given** ESLint has any error, **When** the quality job runs, **Then** the job fails and the PR cannot be marked green  
   _id: `us-001-ac2` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
3. **Given** pixel-gate is installed in CI, **When** the job checks out eval-tools-for-agents, **Then** it uses the pinned SHA b9370f8 (bumped by D-042) and Playwright 1.65.1  
   _id: `us-001-ac3` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### User Story 2 - Lint baseline at zero errors (US-002, Priority: P1)

As a contributing coding agent, I want the existing 21 ESLint errors fixed without behaviour change, so that the lint gate can be blocking from day one.

Fix no-explicit-any, unescaped entities, JSX-in-try/catch, setState-in-effect, prefer-const and require-imports findings.

**Independent Test**: pnpm lint, pnpm typecheck, pnpm test.

**Acceptance Scenarios**:
1. **Given** the repo on the foundations branch, **When** pnpm lint runs, **Then** 0 errors are reported  
   _id: `us-002-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
2. **Given** the lint fixes are applied, **When** pnpm test runs, **Then** all existing 41 tests still pass  
   _id: `us-002-ac2` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### User Story 3 - Spec Kit constitution, specs and docs layout (US-003, Priority: P1)

As Benjamin, the site owner, I want all requirements, decisions and agent context to live in the repo (not the README), so that I can review the whole process and any agent can pick up the work.

specify init (agy integration), constitution (TDD, pixel-gate, tokens-only, anti-slop, budgets), specs/001..015, docs/ (BA, architecture, ADRs, design, QA, DevOps, decision log), agents/ context and memory.

**Independent Test**: Doc link check script (scripts/check-doc-links.mjs) in CI.

**Acceptance Scenarios**:
1. **Given** a new agent opens the repo, **When** it reads agents/README.md, **Then** it finds the constitution, specs index and decision log within two links  
   _id: `us-003-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
2. **Given** the README, **When** a visitor opens it on GitHub, **Then** it describes the website only, not the process  
   _id: `us-003-ac2` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### User Story 4 - Deterministic pixel-gate mode and first references (US-004, Priority: P2)

As a contributing coding agent, I want a ?pg=1 mode that freezes the console, hides Feeling Lucky timers, locks the default theme and masks live data, so that pixel-gate references are stable across runs.

Add a deterministic render flag, pixel-gate.config.json routes, masks, acceptance.md and scenarios.json, references captured on Linux Chromium 1.65.1.

**Independent Test**: Unit test for the flag hook; pixel-gate CI job.

**Acceptance Scenarios**:
1. **Given** the site runs with ?pg=1, **When** pixel-gate runs twice in a row, **Then** mismatchPct between the runs is 0  
   _id: `us-004-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
2. **Given** a route has a committed reference, **When** pixel-gate runs in CI, **Then** Gate 2 blocks when mismatchPct > 0.5  
   _id: `us-004-ac2` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### Edge Cases

- eval-tools main moves: CI stays on the pinned SHA until a PR bumps it deliberately.
- Vercel preview not available or protected: blocking checks run on a local `next start` only; preview checks are advisory.
- Generated files changed by build (`src/lib/generated-fragments-cache.json`): CI does not commit them; a follow-up removes it from git or makes it deterministic.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: CI MUST run on every pull_request into `version2` and on push to `version2`.
- **FR-002**: CI MUST run, as separate status checks: `quality` (eslint, lint:css, typecheck, vitest with coverage), `build` (next build), `e2e` (Playwright + @axe-core/playwright against `next start`), `pixel-gate` (Linux, pinned).
- **FR-003**: pixel-perfect-gate MUST be installed from `neobenjax/eval-tools-for-agents` at SHA `b9370f837447aa3f4046b08add576a36ce40c6e8` (bumped by D-042) with Playwright Chromium 1.65.1.
- **FR-004**: pixel-gate MUST be report-only (non-blocking) while the v1 front page is live, and MUST become blocking in the same PR that commits the first v2 references (US-004). This switch is a one-line change in `.github/workflows/ci.yml` (`PIXEL_GATE_BLOCKING`).
- **FR-005**: The repo MUST keep ESLint at zero errors; warnings are tracked and reduced per milestone.
- **FR-006**: Spec Kit MUST be initialised with the `agy` integration, and `.specify/memory/constitution.md` MUST hold the project constitution.
- **FR-007**: Documentation MUST live in `docs/`, `specs/`, `agents/` and `.specify/`; README.md MUST describe the website only.
- **FR-008**: A deterministic render mode (`?pg=1` or `NEXT_PUBLIC_PIXEL_GATE=1`) MUST freeze timers, randomness and live data for visual tests (US-004).
- **FR-009**: Every decision MUST be appended to `docs/decision-log.md`.

### Constitution checks

- Test-first (I), pixel-gate on Linux (II), tokens only (III), platform first (IV), anti-slop and voice (V), honest content (VI), a11y/perf budgets (VII).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of PRs into version2 show all required checks.
- **SC-002**: A seeded failure (lint error, failing test, broken build) turns the corresponding check red.
- **SC-003**: A new agent can find constitution, specs and decision log from agents/README.md in two links.

## Assumptions

- GitHub Actions minutes are available on the public repo.
- Cody reviews as `benjaminszaiagent` (write access).

## Next Spec Kit steps

`/speckit-clarify` (if open questions remain) -> `/speckit-plan` -> `/speckit-tasks` (tests first) -> `/speckit-implement` -> `/speckit-converge`. Open content questions: see `docs/content/open-questions.md`.
