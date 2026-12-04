# Feature Specification: Front page: latest 3 posts
**Feature Branch**: `feat/008-front-page-latest-posts`
**Milestone**: M1
**Created**: 2026-12-04
**Status**: Draft (foundations PR)
**Input**: 'Recent posts ... latest 3 will be just fine ... no need to put dates on the front page.'

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Latest 3 posts, no dates (US-012, Priority: P2)

As a visitor (peer engineer, recruiter, collaborator), I want to see the three newest posts, so that I see what Benjamin is working on and thinking about now.

Shows the latest 3 published articles (site-first, imported LinkedIn posts included). No dates on the front page. Excludes posts with authorship: needs-verification. No engagement counts.

**Independent Test**: Content loader unit tests; RTL section test.

**Acceptance Scenarios**:
1. **Given** 4 published articles exist, **When** the front page renders, **Then** only the 3 newest show, without dates  
   _id: `us-012-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
2. **Given** an article has authorship needs-verification, **When** the list is built, **Then** it is excluded  
   _id: `us-012-ac2` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### Edge Cases

- Fewer than 3 posts: show what exists, no empty slots.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Show the 3 newest published articles, without dates, linking to `/articles/<slug>`.
- **FR-002**: Exclude `authorship: needs-verification` and `status: draft`.
- **FR-003**: Do not show engagement counts.
- **FR-004**: Images MUST be local (content/articles assets), never media.licdn.com.

### Constitution checks

- Test-first (I), pixel-gate on Linux (II), tokens only (III), platform first (IV), anti-slop and voice (V), honest content (VI), a11y/perf budgets (VII).

### Key Entities

- Article: slug, title, summary, date, source (site|linkedin), canonical, linkedinUrl, media, authorship, status.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Section renders from content only (no network).

## Assumptions

- Initial latest 3 (excluding the 2026-11-17 post): 2026-12-02 pixel-perfect-gate, 2026-11-30 AI server exam, 2026-11-03 open-data MCP server.

## Next Spec Kit steps

`/speckit-clarify` (if open questions remain) -> `/speckit-plan` -> `/speckit-tasks` (tests first) -> `/speckit-implement` -> `/speckit-converge`. Open content questions: see `docs/content/open-questions.md`.
