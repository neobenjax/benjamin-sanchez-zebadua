# For coding agents working on v2

Read in this order:

1. [Constitution](../.specify/memory/constitution.md): the non-negotiables (TDD, tokens only, pixel-gate on Linux, anti-slop, voice, honest content, budgets).
2. [context.md](context.md): what this site is, who is involved, where inputs come from.
3. The spec for your story: [../specs/](../specs/) (`NNN-*/spec.md`, then `plan.md`, `tasks.md`).
4. [Decision log](../docs/decision-log.md) and [open content questions](../docs/content/open-questions.md).
5. [QA plan](../docs/qa/qa-plan.md): how to run the gates locally and loop.

## Commands

| Task | Command |
|---|---|
| Install | `pnpm install` |
| Dev | `pnpm dev` |
| Quality gate | `pnpm ci:quality` |
| Build + e2e | `pnpm build && pnpm test:e2e` |
| pixel-gate (needs `pixel-gate` on PATH, site on :3311) | `pnpm start --port 3311 & pnpm pixel-gate` |
| Story map | `pnpm storymap` |
| Render a Linear story | `pnpm issue:render US-009` |

## Skills

- Spec Kit skills: `.agents/skills/speckit-*` (`/speckit-specify`, `/speckit-plan`, `/speckit-tasks`, `/speckit-implement`, `/speckit-converge`, ...).
- Existing project skills: `.agents/skills/{content-creator, design-system-auditor, design-system-tuner, ui-component-builder}`. They predate v2; where they say "FinTech" or hard-code v1 colours, the constitution wins. Updating them is part of M1.
- pixel-perfect-gate skill: installed by `node tools/pixel-perfect-gate/scripts/install.mjs` from eval-tools-for-agents (links into Antigravity and Cursor).
- External backbones: gemini-frontend-design (`docs/research/ref-gemini-frontend-design-SKILL.md`), modern-web-guidance (`npx modern-web-guidance@latest search "<task>"`).

## Memory

[memory/](memory/) holds dated notes agents should keep between sessions (facts learned, gotchas). Append, do not rewrite.
