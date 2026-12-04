# Feature Specification: Feeling Lucky v2
**Feature Branch**: `feat/006-feeling-lucky-v2`
**Milestone**: M1
**Created**: 2026-12-04
**Status**: Draft (foundations PR)
**Input**: 'The Feeling Lucky button ... allows users to be curious, click it and see that the whole website colours have changed.'

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Feeling Lucky re-rolls palette and type (US-007, Priority: P2)

As a visitor (peer engineer, recruiter, collaborator), I want a small dice control that re-rolls the whole site look, so that curiosity is rewarded and I see the design system is real.

Keep the existing behaviour (appears after a delay, once per session, non-persistent) and extend it: picks a vetted palette AND font pairing, applies through a View Transition wipe, with a reduced-motion instant swap and a way back to the default.

**Independent Test**: Extend FeelingLuckyButton.test.tsx; pixel-gate scenario feeling-lucky (masked result area).

**Acceptance Scenarios**:
1. **Given** I click Feeling Lucky, **When** the theme changes, **Then** colour and typography both change and contrast stays AA  
   _id: `us-007-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
2. **Given** prefers-reduced-motion is set, **When** I click Feeling Lucky, **Then** the theme swaps with no animated wipe  
   _id: `us-007-ac2` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
3. **Given** I re-rolled the theme, **When** I reload in a new session, **Then** the default theme is back  
   _id: `us-007-ac3` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### Edge Cases

- Rapid repeated clicks: transitions do not stack (skip if one is running).
- Deterministic mode: control hidden.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Keep: appears after a delay, once per session (sessionStorage), applies without persisting.
- **FR-002**: Re-roll MUST pick a vetted palette AND a vetted font pairing, never the current one, and keep AA contrast.
- **FR-003**: Theme swap MUST use a View Transition (clip-path reveal from the control) when supported; instant swap under reduced motion or no support.
- **FR-004**: A 'back to default' affordance MUST be available after a re-roll.
- **FR-005**: The control MUST have an accessible name and visible focus; no idle bobbing animation.

### Constitution checks

- Test-first (I), pixel-gate on Linux (II), tokens only (III), platform first (IV), anti-slop and voice (V), honest content (VI), a11y/perf budgets (VII).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of re-rolled themes pass AA contrast in a 200-roll property test.

## Assumptions

- None beyond the constitution.

## Next Spec Kit steps

`/speckit-clarify` (if open questions remain) -> `/speckit-plan` -> `/speckit-tasks` (tests first) -> `/speckit-implement` -> `/speckit-converge`. Open content questions: see `docs/content/open-questions.md`.
