# Feature Specification: GitHub profile README
**Feature Branch**: `feat/014-github-profile-readme`
**Milestone**: M4
**Created**: 2026-12-04
**Status**: Generator, weekly dry-run health check, and copy-ready profile-repo template built (SIDE-61); `neobenjax/neobenjax` does not exist yet
**Input**: 'GitHub lets you personalize your homepage by syncing a repo ... inspiration samiromer2.' Creating neobenjax/neobenjax approved (t5u), scheduled for M4.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - GitHub profile README generated from site data (US-025, Priority: P3)

As a visitor (peer engineer, recruiter, collaborator), I want Benjamin's GitHub profile to match his site, so that I get the same story wherever I find him.

Create public neobenjax/neobenjax (approved). An Action renders README.md from pinned GitHub repos, the value line, recent articles, and Website/LinkedIn contact data (no email).

**Independent Test**: Snapshot test of the generated README.

**Acceptance Scenarios**:
1. **Given** pinned GitHub repos or site data change, **When** the scheduled or manual profile workflow runs, **Then** neobenjax/neobenjax README is updated by PR  
   _id: `us-025-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### Edge Cases

- Profile repo token scope: running the workflow inside `neobenjax/neobenjax` uses the built-in `GITHUB_TOKEN` (public site repo and public pinned repos, opening a PR via `contents: write` and `pull-requests: write`).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Create public repo `neobenjax/neobenjax` (approved) in M4.
- **FR-002**: README generated from site data (name, value line, recent articles, Website and LinkedIn contact without email) and pinned GitHub repos (top 6 in pin order).
- **FR-003**: Generation script lives in this repo; an Action opens a PR on the profile repo when data changes.
- **FR-004**: No badges wall; a short, plain layout consistent with the site voice.

### Constitution checks

- Test-first (I), pixel-gate on Linux (II), tokens only (III), platform first (IV), anti-slop and voice (V), honest content (VI), a11y/perf budgets (VII).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Profile README matches pinned GitHub repos and site data after each scheduled or manual workflow run (landed via PR).

## Assumptions

- SIDE-61 builds the generator, its snapshot test, a weekly + manual dry-run workflow in this repo, and a copy-ready template in `scripts/profile/profile-repo/` that opens a PR into `neobenjax/neobenjax` once that repo exists. Creating `neobenjax/neobenjax` waits for Benjamin.
- None beyond the constitution.

## Next Spec Kit steps

`/speckit-clarify` (if open questions remain) -> `/speckit-plan` -> `/speckit-tasks` (tests first) -> `/speckit-implement` -> `/speckit-converge`. Open content questions: see `docs/content/open-questions.md`.
