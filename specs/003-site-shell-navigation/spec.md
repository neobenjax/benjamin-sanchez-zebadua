# Feature Specification: Site shell: navigation and footer
**Feature Branch**: `feat/003-site-shell-navigation`
**Milestone**: M1
**Created**: 2026-12-04
**Status**: Draft (foundations PR)
**Input**: 'Just Full name in the navigation bar.' 'The options won't be anchors to the front-page, will be links to other pages.' 'Footer with minor information for now ... just my ways of contacting me and the 2026 quote.'

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Name-only navigation with real page links (US-008, Priority: P1)

As a visitor (peer engineer, recruiter, collaborator), I want a clean nav with Benjamin's full name and links to Projects, Articles, Experience and About, so that I know whose site this is and can go straight to what I want.

Nav shows "Benjamin Sanchez Zebadua" only (no titles, no Fintech). Items are links to pages, not anchors. Single line at 1440 and a compact disclosure menu at 390. Active page state, skip link.

**Independent Test**: RTL nav tests; e2e nav flow; pixel-gate Gate 1 at both viewports.

**Acceptance Scenarios**:
1. **Given** I open any page, **When** I read the nav, **Then** it shows the full name and no job title  
   _id: `us-008-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
2. **Given** I click Projects, **When** the page loads, **Then** the URL is /projects, not an anchor on /  
   _id: `us-008-ac2` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
3. **Given** a 390px viewport, **When** the page renders, **Then** the nav does not overflow and the menu is keyboard operable  
   _id: `us-008-ac3` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### User Story 2 - Simple footer with contact and the year (US-013, Priority: P2)

As a visitor (peer engineer, recruiter, collaborator), I want a quiet footer with ways to reach Benjamin, so that I can contact him from any page.

LinkedIn, email, GitHub, a short line and (c) 2026. No "engine v1.0" claims or Fintech wording.

**Independent Test**: RTL footer test; Gate 3 static audit (no dead hrefs).

**Acceptance Scenarios**:
1. **Given** any page, **When** I reach the footer, **Then** I see LinkedIn, email and GitHub links and no product-version claims  
   _id: `us-013-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### Edge Cases

- Very long name at 390px: wordmark wraps to two lines max, no overflow.
- JS disabled: nav links still work.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Nav MUST show 'Benjamin Sanchez Zebadua' as the wordmark linking to `/`, with no job title.
- **FR-002**: Nav items MUST be route links: Projects (`/projects`), Articles (`/articles`), Experience (`/experience`), About (`/about`). The personalizer (`/theme-personalize`) is reachable by direct URL only (no nav or footer link, D-082).
- **FR-003**: Nav MUST stay on one line at 1440px and collapse to an accessible disclosure menu at narrow widths (under 48rem): an icon-only hamburger button with accessible name "Open menu" when closed and "Close menu" when open, `aria-expanded` and `aria-controls`, and a tap target of at least 44x44px, Escape closes and returns focus to the button, choosing a link or changing route closes it, DOM order equals visual and tab order. Without JavaScript the plain wrapped link row stays and the button is hidden (SIDE-66, D-052).
- **FR-004**: Current page MUST be indicated with `aria-current=page`.
- **FR-005**: A skip link MUST be the first focusable element.
- **FR-006**: Footer MUST show LinkedIn, email (benjaminsz.work@gmail.com), GitHub and the year line; MUST NOT show version claims ('Agnostic Fragment Engine v1.0') or Fintech wording.
- **FR-007**: Header/footer content MUST stay markdown-driven through the fragment transpiler (content/fragments).

### Constitution checks

- Test-first (I), pixel-gate on Linux (II), tokens only (III), platform first (IV), anti-slop and voice (V), honest content (VI), a11y/perf budgets (VII).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Gate 1 reports zero overflow/clipping on nav and footer at 1440 and 390.
- **SC-002**: axe: zero serious/critical issues.

## Assumptions

- The '2026 quote' means the year line (c) 2026; Benjamin may supply a different quote (open question Q-07).

## Next Spec Kit steps

`/speckit-clarify` (if open questions remain) -> `/speckit-plan` -> `/speckit-tasks` (tests first) -> `/speckit-implement` -> `/speckit-converge`. Open content questions: see `docs/content/open-questions.md`.
