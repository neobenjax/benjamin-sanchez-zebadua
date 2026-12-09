# Feature Specification: Experience timeline
**Feature Branch**: `feat/011-experience-timeline`
**Milestone**: M3
**Created**: 2026-12-04
**Status**: Implemented in SIDE-55 (D-056)
**Input**: Experience is Jobber's domain. B's 7-second clarity applies here; Story Mode moments layered on top.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Results-first experience timeline from a data file (US-019, Priority: P2)

As a visitor (peer engineer, recruiter, collaborator), I want a clear timeline of roles with what Benjamin did and what happened, so that I understand his path in under a minute.

content/experience/experience.yaml (Jobber-owned, replaceable) validated by Zod. Exact titles, Product Owner never Product Manager, honest numbers only, unconfirmed items excluded. 7-second scan (role, company, dates, one result) with drill-down; Story Mode scroll moment as progressive enhancement.

**Independent Test**: Schema + rules tests over the data file; RTL; pixel-gate experience route.

**Acceptance Scenarios**:
1. **Given** experience.yaml is replaced with a new version, **When** the build runs, **Then** the timeline renders the new data with no code change  
   _id: `us-019-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
2. **Given** an entry contains the word "Product Manager", **When** validation runs, **Then** the build fails with a clear message  
   _id: `us-019-ac2` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
3. **Given** an achievement is marked to-confirm, **When** production builds, **Then** it is not rendered  
   _id: `us-019-ac3` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### Edge Cases

- Gap periods: shown neutrally or omitted per Jobber; never explained with invented reasons.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `content/experience/experience.yaml` MUST be the only source, validated by a Zod schema, and replaceable as a whole file (Jobber's v1 will be refreshed).
- **FR-002**: Validation MUST enforce Jobber's hard rules: exact titles (BBVA: Official title: Senior Software Developer (Oct 2019 – Oct 2024); acting Jr Tech Lead (~Mar 2020 – Feb 2022) and acting Tech Lead (May 2023 – Oct 2024); never retitled. Source: Jobber's master data), 'Product Owner' never 'Product Manager', no unconfirmed numbers (items flagged `confirm: false` are excluded from production), AI tools named only as Google Gemini and GitHub Copilot, French as Introductory.
- **FR-003**: CanData entry MUST use the locked title 'Project Lead & Solutions Architect (open-source)', be shown as unpaid open-source and in progress, and follow Atlas's rules.
- **FR-004**: Each role MUST scan in 7 seconds: title, company, dates, one result; details on demand (disclosure).
- **FR-005**: Story Mode scroll rail is a progressive enhancement (CSS scroll-driven), static under reduced motion.

### Constitution checks

- Test-first (I), pixel-gate on Linux (II), tokens only (III), platform first (IV), anti-slop and voice (V), honest content (VI), a11y/perf budgets (VII).

### Key Entities

- Role: id, title, company, location, start, end, nature, achievements[{text, metric?, confirm}], skills[], links[].

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Replacing experience.yaml requires 0 code changes (test with two fixtures).
- **SC-002**: Rule violations fail the build with a readable message.

## Assumptions

- The Full Work History Intake is still unfilled; v1 data is partial.

## Next Spec Kit steps

`/speckit-clarify` (if open questions remain) -> `/speckit-plan` -> `/speckit-tasks` (tests first) -> `/speckit-implement` -> `/speckit-converge`. Open content questions: see `docs/content/open-questions.md`.
