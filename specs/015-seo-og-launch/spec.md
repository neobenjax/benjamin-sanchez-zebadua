# Feature Specification: SEO, OG and launch
**Feature Branch**: `feat/015-seo-og-launch`
**Milestone**: M5
**Created**: 2026-12-04
**Status**: In Progress (US-026 Done via D-062; US-027 and US-028 pending)
**Input**: Linear milestone 'SEO and Open Graph'; launch = version2 -> main with Benjamin's OK.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Metadata and OG images for every page (US-026, Priority: P2)

**Status**: Done (D-062, SIDE-62)

As a visitor (peer engineer, recruiter, collaborator), I want good link previews and search results, so that shared links look intentional.

Next metadata API, per-page titles without Fintech wording, generated OG images from tokens, sitemap, robots, JSON-LD Person.

**Independent Test**: e2e metadata checks.

**Acceptance Scenarios**:
1. **Given** any public route, **When** its HTML is fetched, **Then** it has a unique title, description and og:image  
   _id: `us-026-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### User Story 2 - Performance and a11y budgets enforced (US-027, Priority: P2)

As a visitor (peer engineer, recruiter, collaborator), I want the site to be fast and accessible, so that the care is felt, not claimed.

Lighthouse CI budgets become blocking; remove /old and v1 dead code; image formats; speculation rules.

**Independent Test**: Lighthouse CI job.

**Acceptance Scenarios**:
1. **Given** a PR to version2, **When** Lighthouse CI runs on /, **Then** Perf >= 90, A11y >= 95, LCP <= 2.5 s or the job fails  
   _id: `us-027-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

**Status**: Two-tier Lighthouse CI and first-load JS budgets landed as D-063 (see [performance-budgets.md](../../docs/qa/performance-budgets.md)); dead-code removal, image formats, and speculation rules remain open.

---

### User Story 3 - Launch: version2 to main with Benjamin's OK (US-028, Priority: P2)

As Benjamin, the site owner, I want a launch checklist and a single release PR, so that production changes only when I approve.

Release checklist (content questions closed, budgets green, Vercel preview reviewed), version2 -> main PR.

**Independent Test**: Checklist review.

**Acceptance Scenarios**:
1. **Given** all M0-M5 stories are Done, **When** the release PR is opened, **Then** it waits for Benjamin's approval and is not merged by an agent  
   _id: `us-028-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Every route MUST have a unique title/description without Fintech wording, canonical URL, OG/Twitter images generated from tokens (`next/og`). *(Implemented in D-062 via `src/lib/seo.ts`, `src/lib/og/index.tsx`, and per-route `opengraph-image.tsx` / `twitter-image.tsx` using `SIGNAL_PAPER_TOKENS` and static TTFs under `src/fonts/og/`.)*
- **FR-002**: sitemap.xml, robots.txt, JSON-LD Person. *(Implemented in D-062 via `src/app/sitemap.ts` for indexable routes only, `src/app/robots.ts`, and `src/components/v2/PersonJsonLd.tsx` on `/`.)*
- **FR-003**: Lighthouse CI budgets from the constitution become blocking.
- **FR-004**: Remove `/old`, v1 Hero/Footer/Navigation and dead code.
- **FR-005**: Release PR version2 -> main is opened by Fatha and merged only by Benjamin.

### Constitution checks

- Test-first (I), pixel-gate on Linux (II), tokens only (III), platform first (IV), anti-slop and voice (V), honest content (VI), a11y/perf budgets (VII).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Lighthouse mobile: Perf >= 90, A11y >= 95, SEO >= 95.
- **SC-002**: Zero 404s in a crawl of the built site.

## Assumptions

- None beyond the constitution.

## Next Spec Kit steps

`/speckit-clarify` (if open questions remain) -> `/speckit-plan` -> `/speckit-tasks` (tests first) -> `/speckit-implement` -> `/speckit-converge`. Open content questions: see `docs/content/open-questions.md`.
