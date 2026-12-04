# Feature Specification: Console v2
**Feature Branch**: `feat/005-console-v2`
**Milestone**: M1
**Created**: 2026-12-04
**Status**: Draft (foundations PR)
**Input**: 'The console animation but making it more profound, stand out as it shows that I like coding.'

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Console v2: a build log that shows I like coding (US-010, Priority: P2)

As a visitor (peer engineer, recruiter, collaborator), I want a terminal moment that types real commands about Benjamin's actual work, so that I feel the craft instead of reading a claim about it.

Typed component driven by a script file (content/console/*.md): boot sequence, real recent repo activity and posts, plain-voice replies. Scoped mono font token. Reduced motion shows the final state. Pauses off-screen.

**Independent Test**: Unit tests for the script parser and timing reducer; pixel-gate mask/freeze.

**Acceptance Scenarios**:
1. **Given** the console scrolls into view, **When** motion is allowed, **Then** it types the script and then idles without looping endlessly  
   _id: `us-010-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
2. **Given** prefers-reduced-motion, **When** the console renders, **Then** the full transcript is shown statically  
   _id: `us-010-ac2` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
3. **Given** ?pg=1 deterministic mode, **When** pixel-gate captures, **Then** the console shows a fixed frame  
   _id: `us-010-ac3` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### Edge Cases

- Script empty or invalid: component renders nothing and logs once in dev.
- Very long output lines wrap without horizontal scroll at 390px.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The console MUST be driven by a script file (`content/console/home.md`) of typed steps: command, output, pause.
- **FR-002**: The script MAY include live lines generated at build time from real data (latest commits on curated repos, latest article titles); it MUST NOT show fake telemetry (fake LIVE dots, fake percentages).
- **FR-003**: Animation MUST start when visible (IntersectionObserver), pause when hidden, run once, then idle with a replay control.
- **FR-004**: Reduced motion MUST render the final transcript statically.
- **FR-005**: Deterministic mode MUST render a fixed frame.
- **FR-006**: Mono font MUST come from `--font-mono`; colours from tokens.
- **FR-007**: The console MUST NOT delay the hero's LCP (renders after, below or beside without blocking).

### Constitution checks

- Test-first (I), pixel-gate on Linux (II), tokens only (III), platform first (IV), anti-slop and voice (V), honest content (VI), a11y/perf budgets (VII).

### Key Entities

- ConsoleStep: kind (cmd|out|pause), text, delayMs.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: CLS contribution 0 (reserved height).
- **SC-002**: Unit tests cover parser and timing reducer at >= 90% lines.

## Assumptions

- Antigravity 'agy' command style is kept as a nod to his tooling.

## Next Spec Kit steps

`/speckit-clarify` (if open questions remain) -> `/speckit-plan` -> `/speckit-tasks` (tests first) -> `/speckit-implement` -> `/speckit-converge`. Open content questions: see `docs/content/open-questions.md`.
