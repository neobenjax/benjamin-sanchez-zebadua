# Feature Specification: Projects index and project pages
**Feature Branch**: `feat/009-projects-pages`
**Milestone**: M2
**Created**: 2026-12-04
**Status**: Draft (foundations PR)
**Input**: 'Projects plus per-project README pages via the transpiler.'

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Projects index page (US-014, Priority: P2)

As a visitor (peer engineer, recruiter, collaborator), I want a /projects page with all featured projects, so that I can browse beyond the top 6.

Lists curated projects grouped by status (active, in progress, archived) with the why line and links.

**Independent Test**: RTL + e2e + pixel-gate projects route.

**Acceptance Scenarios**:
1. **Given** I open /projects, **When** the page loads, **Then** all non-draft curated projects are listed with their why line  
   _id: `us-014-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### User Story 2 - Project page from the repo README via the transpiler (US-015, Priority: P2)

As a visitor (peer engineer, recruiter, collaborator), I want a page per project rendered from its README in the site's look, so that I can go deeper without leaving the site.

Sync fetches README.md into content/projects/<slug>/README.md; unified/remark/rehype + rehype-sanitize + Shiki renders it with site components; relative links/images rewritten to GitHub.

**Independent Test**: Transpiler unit tests with fixture READMEs; e2e for one project page.

**Acceptance Scenarios**:
1. **Given** a synced README with a relative image, **When** the project page renders, **Then** the image URL points to the GitHub raw file and loads  
   _id: `us-015-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
2. **Given** a README containing a script tag, **When** it is rendered, **Then** the script is stripped  
   _id: `us-015-ac2` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### Edge Cases

- README missing: page shows the why line and repo link only.
- Huge README: table of contents and lazy sections.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `/projects` MUST list all non-hidden curated projects grouped by status.
- **FR-002**: `/projects/[slug]` MUST render the synced README with unified (remark-gfm, rehype-sanitize, Shiki) inside site components.
- **FR-003**: Relative links and images MUST be rewritten to GitHub URLs for the repo's default branch.
- **FR-004**: Raw HTML MUST be sanitised; scripts/iframes stripped.
- **FR-005**: Each page MUST show the why line, status and repo link (unless excluded by content rules).

### Constitution checks

- Test-first (I), pixel-gate on Linux (II), tokens only (III), platform first (IV), anti-slop and voice (V), honest content (VI), a11y/perf budgets (VII).

### Key Entities

- ProjectReadme: slug, markdown, fetchedAt, sha.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Fixture READMEs render with zero axe serious issues.

## Assumptions

- None beyond the constitution.

## Next Spec Kit steps

`/speckit-clarify` (if open questions remain) -> `/speckit-plan` -> `/speckit-tasks` (tests first) -> `/speckit-implement` -> `/speckit-converge`. Open content questions: see `docs/content/open-questions.md`.
