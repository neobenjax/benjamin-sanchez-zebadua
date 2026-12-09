# Feature Specification: About
**Feature Branch**: `feat/012-about`
**Milestone**: M3
**Created**: 2026-12-04
**Status**: Built in SIDE-56 (copy waits for Benjamin's approval, SC-001)
**Input**: About Me page (placeholder today).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - About page in my own voice (US-020, Priority: P3)

As a visitor (peer engineer, recruiter, collaborator), I want to know Benjamin a bit beyond work, so that the person behind the work is clear.

Short plain-voice bio, Mexico to Canada, how he works, hobbies (snowboard, cycling, kayak, FPV, pets, games) with generated illustrations (Antigravity only).

**Independent Test**: Copy lint; axe; pixel-gate about route.

**Acceptance Scenarios**:
1. **Given** I open /about, **When** the page renders, **Then** the copy passes the voice lint and images have alt text  
   _id: `us-020-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### Edge Cases

- Approved illustrations (D-059): all six hobby illustrations are approved and shown publicly on `/about` as WebP files. Labelled draft blocks (hidden when `VERCEL_ENV` is `production`) stand in for the copy Benjamin has not supplied (D-057).
- Production shows only facts already in the repo (Ottawa and "From Mexico to Canada", post 003, the role and headline lines, the six hobbies and their approved illustrations). Everything else is a draft block with a question for Benjamin (Q-D1 and Q-D3 still pending). The page stays `noindex` until the PR that lands his final copy (Q-D5).
- Illustrations (Q-D4, D-059): a new set of six in the art direction of the front page plates, all six approved by Benjamin on Dec 8-9, 2026 and committed as WebP files (`public/art/about-<id>.webp` and `-640.webp`); source PNGs are not committed.
- The page quotes no external person. If it ever does, the nickname rule applies (D-054).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Short plain-voice bio (Mexico to Canada, how he works).
- **FR-002**: Six hobbies (snowboard, cycling, kayak, FPV, pets, games; Benjamin, Q-D3, 2026-12-08), one illustration each, illustrated with images generated through Antigravity only (no API keys), one consistent art direction.
- **FR-002a**: The hobbies list is Benjamin-sourced (he supplies or confirms it); the About page itself is site-native. See `docs/content/sources.md`.
- **FR-003**: No stylised likeness of Benjamin unless he provides reference photos (default: gear/abstract art).
- **FR-004**: Copy passes voice lint. `src/lib/voiceLint.ts` holds the banned words from `docs/design/voice-and-tone.md` (a test fails if the lists differ) and runs over the rendered page text in every environment, drafts included.
- **FR-005**: Every image has non-empty alt text. The photo is post 003's cover with the alt text "Benjamin seated in a classroom, resting an arm on the back of a chair." (the same file and alt as the post, checked by a test).
- **FR-006**: Unconfirmed copy and art are draft blocks (`data-draft`, class `v2-draft`) that are absent from production HTML (same rule as the project why lines).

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
