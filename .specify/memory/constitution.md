# benjaminsz.com v2 Constitution

This constitution governs every spec, plan, task, PR and agent run in this repository. It overrides habits, defaults and generated suggestions. Spec Kit commands (`/speckit-*`) MUST read it before acting.

## Core Principles

### I. Test-First, always (NON-NEGOTIABLE)
- Red, green, refactor. A failing test is committed (or at least pushed) before the code that makes it pass.
- Every Acceptance Criterion (Given/When/Then) in a spec maps to at least one automated check:
  - logic and components: Vitest + React Testing Library (+ vitest-axe);
  - flows across pages: Playwright e2e (`e2e/`);
  - visuals, layout and interaction: pixel-perfect-gate (`acceptance.md` heading == `scenarios.json` id, 1:1).
- `/speckit-tasks` output MUST list test tasks before implementation tasks in each phase. `/speckit-implement` MUST NOT mark an implementation task done while its test is red.
- Agents loop until green. Pixel-gate loops follow the gate contract: `--run-id`, `--iteration 1..5`, hard cap 5, obey `loop.continue` / `stopReason`, revert to `loop.best` on regression.

### II. Visual truth is pixel-perfect-gate on Linux
- pixel-perfect-gate is pinned (v0.1.0, `neobenjax/eval-tools-for-agents@8ccb3e13ba038e085b826081332a78c4177ed739`, Playwright/Chromium 1.65.1).
- The blocking bar is `ubuntu-latest` against `next build && next start`. Windows/macOS screenshots are never the reference of truth.
- References live in `pixel-gate/references/<route>/<viewport>.png` (1440x900 desktop, 390x844 mobile), captured on the same pinned Linux Chromium.
- Anything timed or random (console typing, Feeling Lucky, clocks, live GitHub data) is masked or frozen by a `?pg=1` deterministic mode. The theme is locked to the default preset during gate runs.
- Fonts are self-hosted (`next/font/local` or bundled `next/font/google`). No third-party font or image CDNs at runtime.
- Gate 1 (layout/runtime) has zero findings for every gated route. Gate 2 `mismatchPct <= 0.5` unless a spec documents a lower bar.

### III. Design tokens are the only source of style
- All colour, typography, radius, spacing, shadow and motion values come from CSS custom properties defined by the token layer (`src/app/tokens*.css`, generated from `currentdesigntheme.md` / `config/themes/*.md`).
- No raw hex/rgb/oklch literals, no arbitrary Tailwind colour values (`bg-[#...]`), and no font-family literals in components. Tailwind v4 utilities map to tokens via `@theme inline`.
- The personalizer (`/theme-personalize`) and Feeling Lucky must be able to restyle the entire site, colour AND typography, by changing tokens only. A component that ignores a token is a bug.
- Every token pair used for text meets WCAG 2.2 AA (4.5:1 body, 3:1 large text/UI). Theme generators must clamp to these ratios.
- `!important` is forbidden in CSS (`pnpm lint:css`).

### IV. Platform first (modern-web-guidance)
- Before adding a JS library for a UI behaviour, check the platform via `npx modern-web-guidance@latest search "<task>"` and record the result in the plan. Prefer View Transitions, scroll-driven animations, `@starting-style`, popover/dialog, container queries, `text-wrap: balance|pretty`, OKLCH and relative colour, speculation rules.
- Use a library only when the platform cannot do it, and note why in an ADR.
- Baseline "widely available" features may be used directly; "newly available" features need a fallback or progressive enhancement.

### V. Point of view, not AI slop (gemini-frontend-design + anti-slop)
- One committed visual direction per page, derived from Benjamin's real material (his code, his tools, his hobbies). No generic SaaS template.
- Typography: at most 2 families plus a scoped mono for the console; at most 3 body sizes; nothing under 13px above the fold; body measure <= 65ch; display tracking -0.02em to -0.05em; sentence-case labels.
- Hero: no 50/50 split, monumental headline, <= 25 words of support copy, one primary CTA group, no KPI strip.
- Banned: eyebrow kickers, decorative chips/badges, `01/02` numbering, fake LIVE/SCROLL cues, button walls, card-in-card, generic 3-card rows, idle bobbing, `transition: all`, gradient blobs as decoration, stock emoji as icons, purple-on-slate default palettes.
- Motion: 140-240 ms, `cubic-bezier(0.22, 1, 0.36, 1)`, animate transform/opacity/clip-path only, honour `prefers-reduced-motion` with a static equivalent.
- Copy: Benjamin's voice (`docs/design/voice-and-tone.md`). First person, plain, short sentences. No em dashes. No banned filler words. No "hire me" tone: the site shows the work and the care, it does not beg.
- Every design is critiqued before merge (Impeccable-style critique /40 and Vercel Web Interface Guidelines audit, recorded in the PR).

### VI. Honest content only
- No invented numbers, users, licences, dates, titles or outcomes. Facts come from the input files owned by Jobber (career), Cody (personal projects), Atlas (Canadian Open Data) and pos-t-er (LinkedIn posts), or from Benjamin directly.
- Anything unconfirmed is either left out or rendered as a draft that is excluded from production builds (`status: draft`).
- Current content rules are tracked in `docs/content/open-questions.md`.

### VII. Accessibility and performance budgets
- WCAG 2.2 AA. axe (vitest-axe in unit tests, @axe-core/playwright in e2e) reports zero serious/critical violations.
- Keyboard: every interactive element reachable, visible focus ring from tokens, skip link, single `h1` per page, landmarks.
- Budgets on the front page (mobile, Lighthouse CI on `next start`): Performance >= 90, Accessibility >= 95, Best Practices >= 95, SEO >= 95; LCP <= 2.5 s, CLS <= 0.05, INP <= 200 ms; first-load JS <= 170 KB gz for `/`.
- Heavy visuals (WebGL, large illustrations) are lazy, behind reduced-motion and save-data checks, and never block LCP.

## Delivery rules

- Branching: `main` is production and is never pushed to directly. `version2` is the integration branch. Work happens on `feat/*`, `fix/*`, `docs/*`, `chore/*`, `content/*` branches off `version2`, one PR per story or tightly related set. Content PRs on `content/*` are opened by bots and developers, and Benjamin approves each one.
- PRs into `version2` require green CI (lint, typecheck, unit, build, e2e, pixel-gate, a11y) and a review from Cody (`benjaminszaiagent`). Fatha (the coordinating agent) never self-merges. `version2 -> main` only with Benjamin's explicit OK.
- PR body references the Linear story keys (`SIDE-xx`) and the spec folder (`specs/NNN-*`).
- Conventional Commits. Commits are signed when the committing agent has a signing key configured.
- Each spec follows Spec Kit: `spec.md` -> `plan.md` -> `tasks.md` -> implement -> converge. Specs for M0 are written in full in the foundations PR; plans and tasks are written at the start of each milestone.

## Documentation rules

- README.md describes the website only. Process, architecture and agent material live in `docs/`, `specs/`, `agents/`, `.specify/` and `.agents/`.
- Every significant decision is appended to `docs/decision-log.md` (date, decision, why, who). Larger ones also get an ADR in `docs/architecture/adr/`.

## Governance

- This constitution supersedes other practice docs. Conflicts are resolved in its favour, or the constitution is amended in a PR that bumps the version and records the change in the decision log.
- Reviewers (Cody, Benjamin) check compliance on every PR. A violated principle is a blocking review comment.

**Version**: 1.0.0 | **Ratified**: 2026-12-04 | **Last Amended**: 2026-12-04
