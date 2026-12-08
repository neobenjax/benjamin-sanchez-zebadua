# Feature Specification: Articles
**Feature Branch**: `feat/010-articles`
**Milestone**: M2
**Created**: 2026-12-04
**Status**: Draft (foundations PR)
**Input**: 'I'd prefer to have everything here and then bring LinkedIn referrals here.' Old posts: 'revamp the content ... adapted to the new theme and components, those will be the oldest posts.'

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Articles index with revamped older posts (US-016, Priority: P2)

As a visitor (peer engineer, recruiter, collaborator), I want an /articles page with all posts, newest first, so that I can read the history of Benjamin's work.

Older site posts are revamped into the new components and become the oldest entries. Source shown in typography (site / LinkedIn), no chips.

**Independent Test**: Loader + RTL + pixel-gate articles route.

**Acceptance Scenarios**:
1. **Given** I open /articles, **When** the list renders, **Then** posts are newest first and the revamped older posts are at the end  
   _id: `us-016-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### User Story 2 - Article page with local media and canonical link (US-017, Priority: P2)

As a visitor (peer engineer, recruiter, collaborator), I want to read a full article with its images and video on the site, so that I do not need LinkedIn to read it.

Article layout with local images (never licdn URLs), compressed or externally hosted video, attribution for quoted authors (e.g. Samir Ibrahim), link to the LinkedIn version.

**Independent Test**: Unit test that fails on licdn URLs in content; e2e article page.

**Acceptance Scenarios**:
1. **Given** an imported LinkedIn article, **When** it renders, **Then** all media load from this site or an approved host, not media.licdn.com  
   _id: `us-017-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
2. **Given** an article quotes another person, **When** it renders, **Then** the quote is attributed by name  
   _id: `us-017-ac2` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### Edge Cases

- Post with only a video and no local cover: generated poster frame from the video.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `/articles` MUST list published articles newest first; revamped older site posts come last.
- **FR-002**: `/articles/[slug]` MUST render markdown with local media, attribution for quoted authors (e.g. Samir Ibrahim on the 2026-10-21 post), and a link to the LinkedIn version when one exists.
- **FR-003**: Imported LinkedIn posts MUST keep Benjamin's published wording; only formatting changes.
- **FR-004**: The 2026-11-17 'verified banner' post MUST stay excluded until Benjamin confirms authorship.
- **FR-005**: Video (candata-mcp.mp4, 53 MB) MUST NOT be committed as-is: compress to H.264/AV1 <= 8 MB with a poster frame, or host externally (YouTube/Vercel Blob) and embed lazily (decision pending, Q-05).
- **FR-006**: Engagement counts MUST NOT be shown.
- **FR-007**: Old `/entry/[slug]` URLs MUST redirect to `/articles/[slug]`.

### Constitution checks

- Test-first (I), pixel-gate on Linux (II), tokens only (III), platform first (IV), anti-slop and voice (V), honest content (VI), a11y/perf budgets (VII).

### Key Entities

- Article (see 008).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: No media.licdn.com URL in built HTML (test).
- **SC-002**: Old /entry URLs return 308 to the new path.

## Assumptions

- SIDE-52: older site posts ready for the index live in `content/articles/` with `summary` and `source: site` front matter; the held-back posts were deleted after Q-A1 and Q-A2 (D-047).
- SIDE-53 (D-048): site rows link to `/articles/<slug>` through `articleHref()`; `/entry/<slug>` for article slugs is a 308 to it (FR-007, SC-002). Canonical is `https://benjaminsz.com/articles/<slug>`. Dates are not shown on the page. `/insights` is a 308 to `/articles` (D-049). Video and quote attribution have no content yet (Q-05, Q-B2).
- Otherwise none beyond the constitution.

## Next Spec Kit steps

`/speckit-clarify` (if open questions remain) -> `/speckit-plan` -> `/speckit-tasks` (tests first) -> `/speckit-implement` -> `/speckit-converge`. Open content questions: see `docs/content/open-questions.md`.
