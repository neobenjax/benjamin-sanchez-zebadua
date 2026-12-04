# Workflow: Spec Kit + TDD + gates

1. **Story map** (`docs/product/backlog.mjs` -> `pnpm storymap`) -> codiagram-studio import for visual review.
2. **Linear**: one issue per story (`pnpm issue:render US-xxx` renders the PO template), under the milestone.
3. **Spec** (`/speckit-specify` or edit `specs/NNN-*/spec.md`), then `/speckit-clarify` when content questions block.
4. **Plan** (`/speckit-plan`): records modern-web-guidance lookups and gemini-frontend-design checks.
5. **Tasks** (`/speckit-tasks`): tests first in every phase.
6. **Implement** on `feat/NNN-*` off `version2`: red -> green -> refactor; pixel-gate loop (max 5 iterations).
7. **Converge** (`/speckit-converge`) until "Converged".
8. **PR into `version2`** with the template; CI green; review by Cody (`benjaminszaiagent`).
9. **Merge** by the reviewer flow agreed with Benjamin; `version2 -> main` only with Benjamin's OK.

## Who does what

| Role | Who |
|---|---|
| Lead (BA, architect, PO, QA lead, DevOps) | Fatha |
| Implementation | Fatha / agy (Gemini) / cloud agents on feature branches |
| PR audit | Cody (`benjaminszaiagent`) |
| Career content and voice | Jobber |
| CanData facts | Atlas |
| LinkedIn posts, teasers | pos-t-er (drafts only; Benjamin publishes) |
| pixel-perfect-gate fixes | Cody (eval-tools repo) |
| Approvals | Benjamin |

## Models

agy (Gemini) for heavy planning and design critique, used moderately (weekly quota). Grok for coordination and code.
