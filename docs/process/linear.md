# Linear

Workspace `benjamin-personal-projs`, team Side Projects (SIDE), project [benjamin-sanchez-zebadua](https://linear.app/benjamin-personal-projs/project/benjamin-sanchez-zebadua-a3f9fd2681c3/overview).

## Milestones (restructured 2026-12-04, D-021)

| Milestone | Renamed from |
|---|---|
| M0 Foundations & guardrails | Front page redesign (its scope moved to M1) |
| M1 Front page | Site structure: pages and subpages |
| M2 Projects & Articles | Content pipeline (site + LinkedIn) |
| M3 Experience & About | SEO and Open Graph |
| M4 Automations & profile README | Repo cleanup |
| M5 SEO/OG & launch | Research |
| Research | Recreated at the end with the same purpose |

Renaming in place kept the display order M0..M5, Research (the Linear tools cannot reorder or delete milestones). Each milestone description says which old scope it absorbs. The cancelled SIDE-5..SIDE-9 were left untouched.

## Stories

Descriptions are rendered from [../product/backlog.mjs](../product/backlog.mjs) with `pnpm issue:render US-xxx` (PO template: user story, description, DoR, DoD, Gherkin AC, test notes, spec link).

| Card | Linear | Milestone | Title | Pts |
|---|---|---|---|---|
| US-001 | [SIDE-37](https://linear.app/benjamin-personal-projs/issue/SIDE-37) | M0 | CI quality gates on every PR to version2 | 3 |
| US-002 | [SIDE-38](https://linear.app/benjamin-personal-projs/issue/SIDE-38) | M0 | Lint baseline at zero errors | 2 |
| US-003 | [SIDE-39](https://linear.app/benjamin-personal-projs/issue/SIDE-39) | M0 | Spec Kit constitution, specs and docs layout | 3 |
| US-004 | [SIDE-40](https://linear.app/benjamin-personal-projs/issue/SIDE-40) | M0 | Deterministic pixel-gate mode and first references | 3 |
| US-005 | [SIDE-41](https://linear.app/benjamin-personal-projs/issue/SIDE-41) | M0 | Design tokens v2: OKLCH colour + typography tokens | 5 |
| US-006 | [SIDE-42](https://linear.app/benjamin-personal-projs/issue/SIDE-42) | M1 | Personalizer controls typography as well as colour | 5 |
| US-007 | [SIDE-43](https://linear.app/benjamin-personal-projs/issue/SIDE-43) | M1 | Feeling Lucky re-rolls palette and type | 3 |
| US-008 | [SIDE-44](https://linear.app/benjamin-personal-projs/issue/SIDE-44) | M1 | Name-only navigation with real page links | 3 |
| US-009 | [SIDE-45](https://linear.app/benjamin-personal-projs/issue/SIDE-45) | M1 | Hero that says what I do, in my words | 5 |
| US-010 | [SIDE-46](https://linear.app/benjamin-personal-projs/issue/SIDE-46) | M1 | Console v2: a build log that shows I like coding | 5 |
| US-011 | [SIDE-47](https://linear.app/benjamin-personal-projs/issue/SIDE-47) | M1 | Live top-6 projects told as why I built them | 5 |
| US-012 | [SIDE-48](https://linear.app/benjamin-personal-projs/issue/SIDE-48) | M1 | Latest 3 posts, no dates | 3 |
| US-013 | [SIDE-49](https://linear.app/benjamin-personal-projs/issue/SIDE-49) | M1 | Simple footer with contact and the year | 2 |
| US-014 | [SIDE-50](https://linear.app/benjamin-personal-projs/issue/SIDE-50) | M2 | Projects index page | 3 |
| US-015 | [SIDE-51](https://linear.app/benjamin-personal-projs/issue/SIDE-51) | M2 | Project page from the repo README via the transpiler | 5 |
| US-016 | [SIDE-52](https://linear.app/benjamin-personal-projs/issue/SIDE-52) | M2 | Articles index with revamped older posts | 3 |
| US-017 | [SIDE-53](https://linear.app/benjamin-personal-projs/issue/SIDE-53) | M2 | Article page with local media and canonical link | 3 |
| US-018 | [SIDE-54](https://linear.app/benjamin-personal-projs/issue/SIDE-54) | M2 | Site-first publishing: article URL to LinkedIn teaser draft | 3 |
| US-019 | [SIDE-55](https://linear.app/benjamin-personal-projs/issue/SIDE-55) | M3 | Results-first experience timeline from a data file | 5 |
| US-020 | [SIDE-56](https://linear.app/benjamin-personal-projs/issue/SIDE-56) | M3 | About page in my own voice | 3 |
| US-021 | [SIDE-57](https://linear.app/benjamin-personal-projs/issue/SIDE-57) | M3 | CV button as a pluggable asset | 2 |
| US-022 | [SIDE-58](https://linear.app/benjamin-personal-projs/issue/SIDE-58) | M4 | Scheduled GitHub projects sync opens a PR | 5 |
| US-023 | [SIDE-59](https://linear.app/benjamin-personal-projs/issue/SIDE-59) | M4 | Experience and posts land through PRs from Jobber and pos-t-er | 3 |
| US-024 | [SIDE-60](https://linear.app/benjamin-personal-projs/issue/SIDE-60) | M4 | Linear sync from PR keys | 2 |
| US-025 | [SIDE-61](https://linear.app/benjamin-personal-projs/issue/SIDE-61) | M4 | GitHub profile README generated from site data | 3 |
| US-026 | [SIDE-62](https://linear.app/benjamin-personal-projs/issue/SIDE-62) | M5 | Metadata and OG images for every page | 3 |
| US-027 | [SIDE-63](https://linear.app/benjamin-personal-projs/issue/SIDE-63) | M5 | Performance and a11y budgets enforced | 3 |
| US-028 | [SIDE-64](https://linear.app/benjamin-personal-projs/issue/SIDE-64) | M5 | Launch: version2 to main with Benjamin's OK | 2 |

## Statuses

Backlog, Todo, In Progress, In Review, Rework, Approved, Done, Canceled, Duplicate. SIDE-37, SIDE-38 and SIDE-39 move to In Review with the foundations PR. Status automation from PR keys is US-024 (needs `LINEAR_API_KEY`, see [../devops/secrets.md](../devops/secrets.md)); until then Fatha moves statuses by hand.
