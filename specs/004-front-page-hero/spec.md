# Feature Specification: Front page hero and contact
**Feature Branch**: `feat/004-front-page-hero`
**Milestone**: M1/M3
**Created**: 2026-12-04
**Status**: Draft (foundations PR)
**Input**: 'Something very powerful, characteristic ... my value proposition ... short, sellable, using my language and tone ... reach out right away through LinkedIn, email mainly, the Download CV ... a button here.' Tone update (t5u): not 'hire me'; 'this guy put a lot of effort and knows what he is doing'.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Hero that says what I do, in my words (US-009, Priority: P1)

As a visitor (peer engineer, recruiter, collaborator), I want to understand in a few seconds what Benjamin does and how he thinks, so that I decide to look at his work or contact him.

Monumental name/line, main line = Jobber value-prop #2, supporting line = #1. <= 25 words support copy, no KPI strip, no "hire me" phrasing. Primary actions: LinkedIn and the contact email; CV button slot (see US-021).

**Independent Test**: Copy lint test (banned words, em dashes) over content/; RTL hero; pixel-gate home reference.

**Acceptance Scenarios**:
1. **Given** I land on /, **When** the hero renders, **Then** the main line and supporting line match the approved copy in content/  
   _id: `us-009-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
2. **Given** I press the email action, **When** my mail client opens, **Then** the address is the contact email (decoded in the browser by `src/lib/contactEmail.ts` and `ContactMailLink`)  
   _id: `us-009-ac2` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
3. **Given** any viewport, **When** the hero renders, **Then** no text under 13px is above the fold and the copy has no em dashes  
   _id: `us-009-ac3` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### User Story 2 - CV button as a pluggable asset (US-021, Priority: P3)

As Benjamin, the site owner, I want the CV button to read its file from one config entry, so that I can drop in a new master CV without code changes.

`SITE.cv` in `src/data/site.ts` is `{ status }` (`'todo' | 'ready'`). Status is now `'ready'` (D-092), so the hero renders a button that downloads `private/cv/benjamin-cv.pdf` through `POST /api/cv` behind Vercel BotID (D-091), with no direct href in HTML. Setting `status` to `'todo'` acts as the off switch so the CV slot shows nothing at all (D-058). A CV tailored to one specific employer is never published.

**Independent Test**: RTL with both configs.

**Acceptance Scenarios**:
1. **Given** `cv.status` is `todo` (off switch), **When** the hero renders, **Then** no CV download button or link is present  
   _id: `us-021-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
2. **Given** `cv.status` is `ready` (default, D-092), **When** the hero renders, **Then** the Download CV button is shown and downloads `private/cv/benjamin-cv.pdf` via `POST /api/cv` with no direct href in HTML  
   _id: `us-021-ac2` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### Edge Cases

- Very wide display font from Feeling Lucky: headline clamps and never overflows (Gate 1).
- No CV yet: layout has no empty gap where the button would be.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The hero MUST render the main line from Jobber value-prop #2: 'I like the part of the work where a business need becomes something a developer can build and a tester can check.'
- **FR-002**: The hero MUST render the supporting line from value-prop #1: 'I sit between business and tech. I make sure both sides understand the problem, then I help build a tool people can use.'
- **FR-003**: Copy MUST come from a content file (`content/pages/home.md`), not hard-coded in components.
- **FR-004**: Contact actions MUST be LinkedIn (profile URL) and a `mailto:` link to the contact email (decoded in the browser by `src/lib/contactEmail.ts` and `ContactMailLink`, with no plain address in server HTML or JS bundles) as one quiet action group, not a button wall.
- **FR-005**: The CV action MUST read `SITE.cv { status }` in `src/data/site.ts`, defaulting to `'ready'` (D-092) so it renders a `<button type="button">` that fetches `POST /api/cv` behind Vercel BotID to download `private/cv/benjamin-cv.pdf` with no direct href in HTML (D-091); setting `status` to `todo` acts as the off switch so the slot shows nothing at all (D-058). A CV tailored to one specific employer MUST NOT be published.
- **FR-006**: The hero MUST follow gemini-frontend-design hero rules (no 50/50 split, monumental type, no KPI strip, bleed behind a borderless header).
- **FR-007**: A copy lint MUST fail the build on em dashes and on the banned word list from docs/design/voice-and-tone.md.

### Constitution checks

- Test-first (I), pixel-gate on Linux (II), tokens only (III), platform first (IV), anti-slop and voice (V), honest content (VI), a11y/perf budgets (VII).

### Key Entities

- SiteConfig: name, email, linkedin, github, cv{href,status}.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a 5-person hallway test, 4/5 can say what Benjamin does after 7 seconds (manual, M1 review).
- **SC-002**: LCP element is the headline text; LCP <= 2.5 s mobile.

## Assumptions

- Benjamin can replace either line later in the content file.

## Next Spec Kit steps

`/speckit-clarify` (if open questions remain) -> `/speckit-plan` -> `/speckit-tasks` (tests first) -> `/speckit-implement` -> `/speckit-converge`. Open content questions: see `docs/content/open-questions.md`.
