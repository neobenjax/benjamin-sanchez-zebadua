# Feature Specification: Front page: live top-6 projects
**Feature Branch**: `feat/007-front-page-projects`
**Milestone**: M1
**Created**: 2026-12-04
**Status**: Draft (foundations PR)
**Input**: 'Showcase my current projects ... a live top 6 from my GitHub or any rewrite I want in the future ... instead of describing what these projects are about, tell why I built them.'

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Live top-6 projects told as why I built them (US-011, Priority: P1)

As a visitor (peer engineer, recruiter, collaborator), I want to see six current projects with the reason each exists, so that I understand how Benjamin connects a business problem with a tool.

Curated content/projects/projects.yaml (order, why override, image, status) with GitHub metadata fallback (ISR). Each item: name, "why I built it" line in Benjamin's voice, status, link. Draft "why" lines are hidden in production. No licences shown. CanData shown as in progress, no Vercel link.

**Independent Test**: Zod schema tests for projects.yaml; loader tests with mocked GitHub; RTL section test.

**Acceptance Scenarios**:
1. **Given** projects.yaml lists 6 projects, **When** the front page renders, **Then** exactly 6 projects show in the curated order  
   _id: `us-011-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
2. **Given** a project has why.status = draft, **When** a production build runs, **Then** that line is not rendered  
   _id: `us-011-ac2` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
3. **Given** the GitHub API is unavailable, **When** the page builds, **Then** the last committed metadata is used and the build passes  
   _id: `us-011-ac3` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### Edge Cases

- Fewer than 6 curated projects: fill from GitHub by pushed_at, excluding forks.
- Repo renamed: build warns and uses the snapshot.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `content/projects/projects.yaml` MUST be the curated source: slug, repo, order, why {text, status: confirmed|draft}, status (active|in-progress|archived), image, links.
- **FR-002**: The front page MUST show exactly the first 6 non-hidden projects in curated order.
- **FR-003**: Build-time GitHub metadata (description, pushed_at, homepage) MUST be fetched with ISR revalidation and fall back to the last committed snapshot on failure.
- **FR-004**: Production MUST hide `why.status: draft` lines (dev shows them with a DRAFT marker).
- **FR-005**: Licences MUST NOT be shown until Benjamin confirms them.
- **FR-006**: Canadian Open Data Agentic Platform MUST be shown as in progress, MUST NOT link its Vercel site, and MUST NOT present user counts, '4 hours vs 12 seconds' or token-savings as measured results.
- **FR-007**: mindbubble MUST NOT link a repo until the repo is public (currently 404).
- **FR-008**: Project status MUST NOT be derived from Linear (the stage sync never ran); use GitHub activity or the curated status field.

### Constitution checks

- Test-first (I), pixel-gate on Linux (II), tokens only (III), platform first (IV), anti-slop and voice (V), honest content (VI), a11y/perf budgets (VII).

### Key Entities

- Project: slug, repo, why, status, image, order, hidden.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Build succeeds with GitHub offline.
- **SC-002**: Zero draft lines in production HTML (test).

## Assumptions

- Initial six come from Cody's and Atlas's inputs and are confirmed by Benjamin (open question Q-01).

## Next Spec Kit steps

`/speckit-clarify` (if open questions remain) -> `/speckit-plan` -> `/speckit-tasks` (tests first) -> `/speckit-implement` -> `/speckit-converge`. Open content questions: see `docs/content/open-questions.md`.
