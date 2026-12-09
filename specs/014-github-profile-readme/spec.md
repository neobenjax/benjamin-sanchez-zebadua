# Feature Specification: GitHub profile README
**Feature Branch**: `feat/014-github-profile-readme`
**Milestone**: M4
**Created**: 2026-12-04
**Status**: Generator and dry-run workflow built (SIDE-61); publishing to the profile repo is not built
**Input**: 'GitHub lets you personalize your homepage by syncing a repo ... inspiration samiromer2.' Creating neobenjax/neobenjax approved (t5u), scheduled for M4.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - GitHub profile README generated from site data (US-025, Priority: P3)

As a visitor (peer engineer, recruiter, collaborator), I want Benjamin's GitHub profile to match his site, so that I get the same story wherever I find him.

Create public neobenjax/neobenjax (approved). An Action renders README.md from projects.yaml, the value line and contact data.

**Independent Test**: Snapshot test of the generated README.

**Acceptance Scenarios**:
1. **Given** projects.yaml changes on main, **When** the profile workflow runs, **Then** neobenjax/neobenjax README is updated by PR  
   _id: `us-025-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### Edge Cases

- Profile repo token scope: needs a fine-grained token or GitHub App with contents:write on neobenjax/neobenjax (open question Q-09).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Create public repo `neobenjax/neobenjax` (approved) in M4.
- **FR-002**: README generated from site data: name, value line, current projects (top-6 with why), recent articles, contact.
- **FR-003**: Generation script lives in this repo; an Action opens a PR on the profile repo when data changes.
- **FR-004**: No badges wall; a short, plain layout consistent with the site voice.

### Constitution checks

- Test-first (I), pixel-gate on Linux (II), tokens only (III), platform first (IV), anti-slop and voice (V), honest content (VI), a11y/perf budgets (VII).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Profile README matches site data after each main merge.

## Assumptions

- SIDE-61 builds only the generator, its snapshot test and a manual dry-run workflow. Creating neobenjax/neobenjax and opening a PR there waits for Benjamin (Q-P3, Q-09).
- None beyond the constitution.

## Next Spec Kit steps

`/speckit-clarify` (if open questions remain) -> `/speckit-plan` -> `/speckit-tasks` (tests first) -> `/speckit-implement` -> `/speckit-converge`. Open content questions: see `docs/content/open-questions.md`.
