# Feature Specification: About
**Feature Branch**: `feat/012-about`
**Milestone**: M3
**Created**: 2026-12-04
**Status**: Draft (foundations PR)
**Input**: About Me page (placeholder today).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - About page in my own voice (US-020, Priority: P3)

As a visitor (peer engineer, recruiter, collaborator), I want to know Benjamin a bit beyond work, so that the person behind the work is clear.

Short plain-voice bio, Mexico to Canada, how he works, hobbies (snowboard, cycling, kayak, FPV) with generated illustrations (Antigravity only).

**Independent Test**: Copy lint; axe; pixel-gate about route.

**Acceptance Scenarios**:
1. **Given** I open /about, **When** the page renders, **Then** the copy passes the voice lint and images have alt text  
   _id: `us-020-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### Edge Cases

- No illustrations yet: typographic layout with no placeholders.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Short plain-voice bio (Mexico to Canada, how he works).
- **FR-002**: Hobbies (snowboard, cycling, kayak, FPV) illustrated with images generated through Antigravity only (no API keys), one consistent art direction.
- **FR-002a**: The hobbies list is Benjamin-sourced (he supplies or confirms it); the About page itself is site-native. See `docs/content/sources.md`.
- **FR-003**: No stylised likeness of Benjamin unless he provides reference photos (default: gear/abstract art).
- **FR-004**: Copy passes voice lint.

### Constitution checks

- Test-first (I), pixel-gate on Linux (II), tokens only (III), platform first (IV), anti-slop and voice (V), honest content (VI), a11y/perf budgets (VII).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Benjamin approves the copy.

## Assumptions

- Benjamin wants the classroom photo from post 003 (`/images/posts/003-intentionality-and-milestones/final-day-cover.jpg`) reused on the About page (SIDE-56, M3, Q-B1). It is his own photo, so FR-003 does not apply to it; reuse its alt text "Benjamin seated in a classroom, resting an arm on the back of a chair." unless he changes it.
- Otherwise none beyond the constitution.

## Next Spec Kit steps

`/speckit-clarify` (if open questions remain) -> `/speckit-plan` -> `/speckit-tasks` (tests first) -> `/speckit-implement` -> `/speckit-converge`. Open content questions: see `docs/content/open-questions.md`.
