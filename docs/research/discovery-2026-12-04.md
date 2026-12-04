# benjaminsz.com v2: Discovery & Analysis

Date: Fri Dec 4, 2026 (America/Toronto). Phase: discovery only. No code, PRs, Linear changes or bot messages were made.
Working clones (read-only research): `/workspace/bsz-discovery/` (portfolio repo, modern-web-guidance, eval-tools-for-agents, spec-kit, codiagram-studio). Raw extracts: `/workspace/bsz-v2/raw/`.

---

## 1. Current live site (benjaminsz.com)

- **Front page `/`** is a "coming soon" cover drawn from the markdown fragment `content/fragments/coming_soon.md`. It has:
  - H1 "Precision in Code. Performance in Finance."
  - Subtitle "< AI Practitioner & FinTech Solutions Architect >"
  - A long statement paragraph and three CTAs: LinkedIn, mailto, Download CV
  - The terminal widget and the fragment footer
  - Page `<title>`: "Benjamin Sanchez Zebadua | FinTech Architect". The FinTech framing is everywhere and has to go.
- **Feeling Lucky** (`src/components/ui/FeelingLuckyButton.tsx`):
  - A floating pill (dice icon, ping dot) that appears after **5 s**, bottom-centre.
  - On click it picks a random saved preset other than the active one, or calls `generateRandomTheme()` if there is none.
  - It calls `applyPreset(preset, false)`, so nothing is written to disk.
  - It sets `sessionStorage.benjaminsz_feeling_lucky_clicked` so it shows only once per session.
  - Covered by `FeelingLuckyButton.test.tsx`.
- **Console animation** (`src/components/ui/TerminalWidget.tsx`):
  - A typewriter "Linux window" with traffic-light dots, title `benjamin@solutions-architect: ~ (agy-cli)`.
  - `$` lines are commands and `> Gemini:` lines are replies, typed at 30 ms/char with 400 ms between lines. It loops after 10 s.
  - Honours `prefers-reduced-motion`. Its lines come from the `## TERMINAL_WIDGET` block of `coming_soon.md`, with defaults hard-coded.
  - The copy is FinTech-flavoured.
- **`/theme-personalize`** ("Design System Engine"):
  - ThemeTuner: a primary seed colour generates 10 tokens via the HueCodex-style `colorEngine.ts`, with a WCAG ratio readout.
  - Derived swatches, design.md view/export/import, a save-as form (`config/themes/<name>-<ts>.md`), and DesignCatalog (buttons, fake financial metrics, data table, forms, cards, terminal, Feeling Lucky).
  - Live default served: **FinTech Midnight** (#0A192F bg, #10B981 accent).
  - Note: repo `currentdesigntheme.md` currently says **Mind Bubble Theme**. The live render may differ because of localStorage or deploy timing (unverified).

### How tokens and the personalizer work

- `ThemeContext.tsx` holds `ThemeTokens` (10 keys: primary_bg, secondary_bg, surface_card, text_primary/secondary/muted, accent, slate_steel, border_subtle, border_accent).
- Those keys map to CSS vars: `--color-primary`, `--color-secondary-bg`, `--color-surface`, `--color-text-*`, `--color-accent`, `--color-secondary`, `--border-subtle`, `--border-accent`.
- Persistence is `localStorage.benjaminsz_theme_config` plus `benjaminsz_saved_theme_presets`, with cross-tab sync via the `storage` event.
- Themes are design.md files (YAML front-matter: colors, typography, rounded, spacing, components). `scripts/transpile-current-theme.mjs` runs at dev/build and does two things:
  - Root `currentdesigntheme.md` becomes `src/app/current-theme-tokens.css`.
  - `config/themes/*.md` become `src/app/pre-installed-themes/*.css` plus `manifest.json`. There are 9 presets: apple, claude, fintech-midnight, formal-brown, green-white, lemon, mind-bubble, neon-purple, nike.
- `POST /api/theme/sync` writes `currentdesigntheme.md` and `config/themes/*.md` through `fs`. This works in local dev. **On Vercel the serverless filesystem is read-only/ephemeral, so this probably cannot persist** (inference, not tested). v2 should treat "save theme" as a local/dev or PR-based action.
- **Gap:** typography exists in design.md YAML but is **not** wired to CSS vars. Only the colour tokens drive the UI, and the font is hard-coded Inter via `next/font`. Benjamin asked for "one part colour palette, other part typography", so this has to be added.

## 2. Repo `neobenjax/benjamin-sanchez-zebadua`

- **Visibility:** public. Default branch `main`. GitHub homepage field: `benjamin-sanchez-zebadua.vercel.app`. Last push 2026-11-11.
- **Branches:** `main`, `feat/markdown-template-docs` (Apr), `feat/system-theme-engine` (May), `feature/version2-frontpage-research` (4 commits, Nov 11, 2026).
  - **`version2` does NOT exist.**
  - The research branch adds `version2_research/` (RESEARCH_AND_PROPOSALS.md, 3 HTML proposals, screenshots) and `researcher_2_animations/` (a "Kinetic Dual-Face Cover" animation plan and test bench). Saved to `raw/prior-version2-RESEARCH_AND_PROPOSALS.md`.
  - Those proposals still lean on the "Architect + Analyst" framing, and the README there mentions three proposals (split cover / editorial / bento).
- **Stack:** Next.js **16.2.3** (App Router, Turbopack), React 19.2.4, TypeScript 5, Tailwind CSS v4 (`@tailwindcss/postcss`), framer-motion 12, gray-matter, react-markdown 10 + remark-gfm, recharts, lucide-react, @vercel/analytics, pnpm, husky + lint-staged (image optimisation with sharp).
- **Markdown-to-HTML "transpiler":**
  - `src/lib/fragments.ts` (438 lines) parses `content/fragments/*.md` into a typed AST (`HeaderAST`, `FooterAST`, `ComingSoonAST`). Directives: `# LEFT_SIDE_HEADER`, `# THREE_COLUMN_LAYOUT`/`## COLUMN`, `# HERO_SECTION`/`## HERO_TITLE`…, `## TERMINAL_WIDGET`.
  - `FragmentRenderer.tsx` renders the AST, with a build cache in `src/lib/generated-fragments-cache.json` and static fallbacks.
  - `src/lib/content.ts` reads `content/{posts,pages,articles}` with front-matter.
  - Posts render at `/entry/[slug]` (SSG). `/insights` lists them.
- **Content:**
  - posts/: 000-template, 000-welcome ("Tax Minimization & Estate Planning"), 001-vibecoding-workflow, 002-digital-identity-infrastructure, 003-intentionality-and-milestones.
  - articles/: cn-cycle-2025, cn-cycle-2026 (Route Captain, CN Cycle for CHEO), mutchmor-2025.
  - pages/about-me.md is a placeholder.
  - Images are under `public/images/posts/`.
- **Other routes:** `/old` (legacy SplitHero page; the Linear "Repo cleanup" milestone already targets it).
- **Agent docs:** `AGENTS.md` (Next 16 directives plus a long role taxonomy), `CLAUDE.md` (stub), `.agents/skills/{content-creator, design-system-auditor, design-system-tuner, ui-component-builder}`, `DOCUMENTATION_BLOG.md`, `currentdesigntheme.md`, `task_list.md`, `tasks/*.md`, `new_features/frontpage-wireframe.jpg` and `reference.png` (referenced by Linear).
- **Tests/CI:**
  - Vitest 4 + RTL + jsdom + vitest-axe. **10 files / 41 tests all pass** (run locally today).
  - `tsc --noEmit` passes. `pnpm build` passes.
  - **ESLint fails: 21 errors / 26 warnings** (no-require-imports, no-explicit-any).
  - `@playwright/test` is a devDependency, and there are custom scripts `test:e2e` (theme tuner) and `test:coming-soon`.
  - **No `.github/` folder, so no GitHub Actions CI exists.**
- **README:** the stock create-next-app README plus "README updated on Nov 3, 2026." It needs a rewrite that describes the website.
- **Vercel config:** no `vercel.json`. `next.config.ts` is empty, so the default Next preset applies. Whether preview deploys are enabled for non-main branches is **unknown** (no Vercel access).
- **Collaborators:** only `neobenjax` (admin). The connected GitHub MCP acts as neobenjax. **There is no separate Cody GitHub account with access on this repo.**

## 3. Backbone skills

### Gemini Frontend Design (`google-gemini/demolab`, v1.0.0, Apache-2.0)

Saved to `raw/gemini-frontend-design-SKILL.md`. Key rules:

- **Point of view:** commit to an unmistakable visual direction derived from the subject's real materials and audience. Avoid beige/terracotta and dark-slate-plus-neon-purple defaults.
- **Framework:** respect the existing framework and tokens. Otherwise use `:root` CSS vars or Tailwind `@theme` (bg, secondary surface, text, muted text at ≥4.5:1, one accent).
- **Typography:**
  - ≤2 font families, with no 3rd mono font unless it's a code or terminal tool. A terminal widget arguably qualifies, but keep it scoped.
  - ≤3 body font sizes. The hero display type and the wordmark are exempt.
  - Nothing under 13px above the fold. Body ≤65ch. Display tracking −0.02 to −0.05em. Sentence-case labels.
- **Hero:**
  - No 50/50 split template. Use a monumental headline at `clamp(3.5rem,7.5vw,8rem)`.
  - ≤25 words of support copy, one primary CTA, no KPI strip, bleed to y=0 behind a borderless header.
  - Kinetic type is OK if it's legible at rest and honours reduced motion.
  - Sustain the same ambition below the fold, with no generic 3-card rows.
- **Imagery:** generate custom images (one per item, consistent lighting and palette, matched aspect ratio). Otherwise use bespoke SVG/canvas. Never guess external URLs.
- **Motion:** 140–240 ms, `cubic-bezier(0.22,1,0.36,1)`. Animate transform/opacity/clip-path. Scroll-driven (`animation-timeline`) for story moments. No idle bobbing, no `transition: all`.
- **Avoid:**
  - Eyebrow kickers, decorative chips and badges, `01/02` numbering.
  - Fake "LIVE"/"SCROLL" cues, button walls, card-in-card.
  - Em-dashes in generated copy, and filler such as "seamless" or "elevate".
- **Verify:** screenshots at desktop (opening and scrolled) and 390×844 mobile. Check no overflow and a single-line nav.
- **Stack recommendation:** none beyond "respect the existing framework; `next/font` or `@font-face`; Tailwind `@theme` or CSS vars". That supports staying on Next.js and Tailwind v4.

### Modern Web Guidance (`GoogleChrome/modern-web-guidance`)

Stewarded by the Chrome, Edge, Firefox and MDN teams. Saved to `raw/modern-web-guidance-SKILL.md`.

- **What it is:** a skill plus CLI: `npx modern-web-guidance@latest search "<task>"`, then `retrieve "<id>"`, then verify. `legacy-scan <path> --json` is only for broad modernisation. It needs Node 22+.
- **Packaging:** ships as a Gemini extension (`gemini-extension.json`), a Cursor plugin and a GitHub plugin.
- **Coverage:** 277 features. Guide folders: accessibility, css, forms, html, js, performance, pwa, security, ui-*, user-experience, visual-design, built-in-ai, wasm, **webmcp**.
- **Relevant here:**
  - Cross-document and element-scoped **View Transitions**, scroll-driven animations, `@starting-style`/display animation.
  - Container queries, subgrid, **OKLCH plus relative colours, `contrast-color()`**, text-wrap balance/pretty.
  - Popover/dialog, anchor positioning, `scheduler.yield`, speculation rules (instant preloading), INP.
- **Stack recommendation:** none (platform-first). It favours native APIs over JS libraries, so motion should start with CSS/View Transitions and only reach for JS libraries where needed.

## 4. YouTube video `_ZSrFN_ayZs`

- **Title:** "This Claude Skill Changed UI Design Forever! (i wish someone showed me this before)". Channel: Create With AI.
- **Transcript:** captured from the page fetch (auto-captions) and summarised in `raw/youtube-_ZSrFN_ayZs.md`. The install commands were shown on screen only and are not in the transcript.

Skills it names, in the video's stacking order, with usability here:

| # | Skill | Source (per video) | Use here? |
|---|---|---|---|
| 1 | **UI UX Pro Max**: design-system generator with palettes, font pairings and an anti-pattern list | community | **Yes, adapted.** Generate the token/typography system and anti-patterns, then feed the result into design.md and the personalizer. Repo URL/licence still to be verified before install. |
| 2 | **frontend-design**: plan palette, type and layout before coding | Anthropic | **Partially.** Gemini Frontend Design already covers this role (Benjamin's mandated backbone). Use one, not both, to avoid conflicting rules. |
| 3 | **Impeccable**: 24 commands (critique scored /40, typeset, layout, bolder/quieter, polish, AI-slop checker) | community | **Yes, as the critique/polish pass.** It's skill markdown, so it's usable from Gemini/agy or a cloud agent. Verify the repo first. |
| 4 | **UI Skills → Baseline UI**: strict small rules (tabular nums, dialogs, motion timing) | open-source collection | **Optional.** It overlaps heavily with Gemini FE design plus modern-web-guidance. |
| 5 | **Web Design Guidelines**: 100+ rule audit (a11y, focus, forms, motion, touch) | Vercel | **Yes, as the audit gate** before pixel-gate. It fits a Next.js/Vercel stack. |
| 6 | **webapp-testing**: browser screenshots at desktop and mobile | Anthropic | **Replaced by pixel-perfect-gate**, which covers the same job deterministically and is Benjamin's own tool. |

## 5. Benjamin's tools

### codiagram-studio (https://neobenjax.github.io/codiagram-studio/, repo `neobenjax/codiagram-studio`, a fork of bpmn-js)

- **WebMCP: yes.**
  - Tools are registered on `navigator.modelContext`, with a polyfill in `webmcp-bridge/browser/webmcp-polyfill.js`.
  - The browser widget pairs the tab with a **local stdio MCP server** (`npm run mcp` → `webmcp-bridge/mcp-server/index.mjs`) over a `127.0.0.1:49271` WebSocket using a 256-bit pairing token.
- **Tool count:** the manifest has **63 tools**; the docs still say 45 (stale). Saved to `raw/codiagram-tools.manifest.json`.
  - Story map tools: `usm_get_map, usm_create_map, usm_set_level_color, usm_add_activity, usm_resize_activity, usm_move_activity_column, usm_add_step, usm_add_detail, usm_update_card, usm_move_card, usm_delete_element, usm_add_release_slice, usm_add_frame, usm_add_connector, usm_auto_layout, usm_export_json, usm_import_json`.
  - Plus `bpmn_*`, `flow_*`, `collab_*`, `gdrive_*`, `diagram_get/set_title`, `export_list_themes`, `export_diagram`.
- **Export formats:**
  - `export_diagram` produces **svg, png (transparent), jpg (white), pdf**, saved locally or to Google Drive, with optional themes and layouts.
  - Editable formats: **`.storymap.json`** (`schema: "user-story-map/1.0"`), `.flow.json`, BPMN XML.
- **Constraint:** WebMCP needs a **real browser tab** on the site, paired to the local MCP server on the same machine. My box has no browser and Benjamin said no Playwright. The options are:
  - (a) Antigravity on Benjamin's Windows PC with its browser, plus `npm run mcp`.
  - (b) A box desktop/browser subagent opening the page, then pairing.
  - Fallback for editable files: write `.storymap.json` offline, then `usm_import_json` once paired.

### pixel-perfect-gate (`eval-tools-for-agents/tools/pixel-perfect-gate`)

Saved to `raw/pixel-perfect-gate-README.md` and `raw/ci.yml`.

- **CLI:** `pixel-gate` runs one pinned Chromium (Playwright 1.65.1). It freezes animations, waits for fonts, and applies a fail-closed network allowlist.
- **Gates:**
  - **Gate 1, layout/runtime:** overflow, clipped text, overlaps, broken images, console errors, HTTP ≥400.
  - **Gate 2, visual:** pixelmatch against committed `references/<route>/<viewport>.png` (maxDiff default 0.5%, masks, a 3-panel composite), or **wireframe mode** that compares landmark boxes within 4 px.
  - **Gate 3, interaction:** `acceptance.md` `## <id>` headings must map 1:1 to `scenarios.json`. A static audit covers accessible names, dead hrefs, covered targets and labels. The scenario runner supports goto/click/fill/toggle/wait.
  - Optional vision verdict.
- **Inputs:** `pixel-gate.config.json` (baseUrl, viewports such as 1440×900 and 390×844, routes, masks, references, acceptance, scenarios, allowNetwork).
- **Output:** one JSON report (schemaVersion 1) plus `.visual-eval/` artifacts and telemetry.
- **Loop contract:** `--run-id <id> --iteration 1..5`, hard cap of 5. Obey `loop.continue`/`stopReason`, revert to `loop.best` on regression, and emit a Playwright `.spec.ts` once green.
- **Milestone 2b:** reference capture from html-file, url, screenshot or design-file.
- **CI:** its own repo runs ubuntu and windows. In our CI: `npm ci`, `npx playwright install --with-deps chromium`, then `node tools/pixel-perfect-gate/scripts/install.mjs --skip-chromium --bin-dir $GITHUB_WORKSPACE/.ci-bin`. It is not an npm package, so CI must check out `neobenjax/eval-tools-for-agents` (public) as a second repo, pinned to a SHA.
  - The pixel bar should block **on Linux only**. Benjamin develops on Windows, and fonts differ, so commit webfonts.
- **Reusable pattern:** the repo's `linear-sync.yml` moves `SIDE-xx` keys from PR bodies to "In Review"/"Approved". It needs a `LINEAR_API_KEY` secret.

## 6. spec-kit (`github/spec-kit`)

- **Install:** `uv tool install specify-cli` (uv 0.x and Python 3.13 are on the box), then `specify init . --integration agy` or `gemini`. Integrations also exist for Gemini CLI, Antigravity (`agy`) and `cursor-agent`. Workflows can drive `agy --print`.
- **SDD flow:** `/speckit-constitution`, then `/speckit-specify`, `/speckit-clarify` (optional), `/speckit-plan`, `/speckit-tasks`, `/speckit-analyze`/`checklist`, `/speckit-implement`, `/speckit-converge`. Repeat implement and converge until "Converged".
  - The templates bake in TDD: the constitution example is "Test-First (NON-NEGOTIABLE)", and `implement.md` runs test tasks before their implementation tasks.
  - There are also bug and assessment extensions.
- **Combining with TDD and our gates:**
  - Put the rules in the constitution: red-green-refactor; every user story's acceptance criteria become Vitest/RTL specs plus pixel-gate `acceptance.md` scenarios before code; CI must be green and pixel-gate must pass within 5 iterations before review.
  - Specs live in `specs/<NNN-feature>/` in the repo, so Benjamin's "all docs in the repo" is satisfied.
- **Agents:**
  - Planning (constitution, specify, plan, tasks) runs at high effort.
  - implement/converge runs at medium effort on agy (Gemini) locally or in a Grok cloud agent on feature branches, with PRs to `version2`.

## 7. GitHub profile README

- `neobenjax/neobenjax` **does not exist** (404). Creating that repo with a README makes it the profile homepage. The connected GitHub account is neobenjax (admin), so the tools could probably create it. **Benjamin's approval is needed** because it's public and externally visible.
- **Inspiration `samiromer2/samiromer2`** (saved to `raw/samiromer2-profile-README.md`):
  - Name plus a one-line title, a short bio paragraph, and shields.io tech badges grouped by row.
  - "What I'm building now" (it includes the COD platform), "Featured projects" (one line each: purpose and stack), certifications, and a Connect line (Portfolio · LinkedIn · Email · city).
- **For Benjamin:** generate it from the same data files as the site (projects top-6, value proposition, contact) through a GitHub Action, so the site and the profile stay in sync.

## 8. Linear: SIDE project `benjamin-sanchez-zebadua` (P-SIDE-3)

- **Project:** status Backlog, priority Medium, lead Benjamin, created 2026-11-05.
  - Description: repo link, Vercel, "feature branches → integration PRs, nothing straight to main".
  - 2 resources.
- **Milestones (6, all 0% progress):**
  1. Front page redesign. References `new_features/frontpage-wireframe.jpg` and `reference.png`.
  2. Site structure: pages and subpages.
  3. Content pipeline (site + LinkedIn).
  4. SEO and Open Graph.
  5. Repo cleanup (remove `src/app/old`, dead code).
  6. Research.
- **Issues (5, all Canceled, none attached to a milestone):** SIDE-5 Front page redesign, SIDE-6 Site structure, SIDE-7 Content pipeline, SIDE-8 SEO/OG, SIDE-9 Repo cleanup. They duplicate the milestone names and were cancelled on Nov 5.
- **Team statuses:** Backlog, Todo, In Progress, In Review, Rework, Approved, Done, Canceled, Duplicate. There are **no issue templates** in the workspace, so the User Story template has to be written into each description or created as a template.

### Proposed cleanup (NOT applied)

- **Rename/restructure milestones into MVP releases** that match the story map's release slices:
  - **M0 Foundations & Guardrails:** version2 branch, CI, spec-kit constitution, pixel-gate config, token v2 in the personalizer, lint fixes. Absorbs "Repo cleanup".
  - **M1 Front page MVP:** nav, hero/value proposition, console v2, Feeling Lucky, top-6 projects, latest 3 posts, footer. Absorbs "Front page redesign".
  - **M2 Projects & Articles:** /projects, /projects/[slug] (README transpiled), /articles with LinkedIn import. Absorbs "Site structure" and "Content pipeline".
  - **M3 Experience & About:** timeline, metrics and illustrations from the Jobber data file; About Me.
  - **M4 Automations & Profile README:** GitHub/LinkedIn/Jobber/Linear sync jobs, plus the neobenjax/neobenjax profile.
  - **M5 SEO, OG & Launch:** metadata, OG images, performance, merge version2 → main with Benjamin's OK. Absorbs "SEO and Open Graph".
- **Keep "Research"** as an ongoing milestone for specs and discovery docs (this doc plus the story map).
- **Leave SIDE-5…9 Canceled.** Optionally archive them or mark them Duplicate of the new milestones, and add a note pointing to the new stories.
- **Use one consistent User Story description format:**
  - As a / I want / So that
  - Description, DoR, DoD, Acceptance Criteria in Gherkin (these map 1:1 to pixel-gate `acceptance.md` IDs)
  - Test plan, spec link (`specs/NNN-*`), story-map card ID
- **Update the project description** to say v2 integration targets the `version2` branch.

## 9. Gemini CLI / Antigravity on the box

- `gemini` is **not installed**.
- **Antigravity CLI `agy` 1.5.24 is installed** (`~/.local/bin/agy`) and **authenticated**. A one-line smoke prompt returned `AGY_OK` in about 7 s.
- Its flags include `--model`, `--effort low|medium|high|xhigh|max`, `--mode plan`, `--print` and `--remote-agent`.
- No pixel-perfect-gate skill links exist yet under `~/.gemini/*/skills`.

## 10. Recommended 2026 stack (decision draft)

### Framework

- **Stay on Next.js 16 App Router + React 19 + TypeScript + Tailwind v4 on Vercel.** Reasons:
  - Gemini FE design says respect the existing framework and tokens.
  - The transpiler, personalizer, tests and Vercel wiring already work, and 41 tests pass.
  - The site needs a server for live GitHub data (ISR).
- Astro 5 would be lighter, but it means a rewrite and losing the personalizer, so I'm not recommending it.

### Design tokens v2

- **Colour:** OKLCH primitives (seed hue scales) feed **semantic CSS custom properties**: bg, surface, ink, muted, accent, accent-ink, focus, border, plus an `fx-*` glow/gradient pair for game effects. Use `color-mix()`, relative colours and `contrast-color()` with fallbacks.
- **Typography:** add tokens `--font-display`, `--font-body`, `--font-mono`, a fluid `--step-*` scale and tracking.
- **Wiring:** Tailwind v4 `@theme inline` maps to the vars. Keep the 10 legacy keys as aliases so existing presets and design.md still import. Extend `designSystemMd.ts`, the transpiler and ThemeTuner with typography controls. Feeling Lucky also randomises the font pairing from a vetted list.

### Motion and visuals

- **CSS first:** cross-document **View Transitions** (Next `viewTransition` experimental flag / React `<ViewTransition>`), scroll-driven animations (`animation-timeline: view()`), `@starting-style`.
- **Motion (framer-motion v12, already installed)** for interactive or gesture motion.
- **GSAP 3 + ScrollTrigger** (now free) only for the cinematic pinned story sections, if needed.
- **Optional WebGL:** OGL or three/R3F for one hero shader or a particle "drone flight" moment, lazy-loaded with a reduced-motion fallback.
- **Smooth scroll:** Lenis, optional.
- **Illustrations:** Gemini **Nano Banana** (needs API access or another image tool) in one consistent art direction, as WebP/AVIF through `next/image`. A **console v2** built as a typed component with a scripted "boot sequence" that morphs into the hero.

### Content

- Keep the markdown-first approach plus Benjamin's fragment transpiler. Move rendering to **unified (remark/rehype) + Shiki** for code, and add **Zod-validated content collections** (Velite or content-collections, or a hand-rolled loader) for `projects/`, `articles/`, `experience/`, `pages/`.
- Treat project READMEs as markdown inputs: fetch them, then sanitise them (rehype-sanitize), then render with the transpiler components.

### Quality and CI

- Vitest + RTL + vitest-axe (unit/component, TDD).
- Playwright e2e (allowed for tests; not for codiagram).
- **pixel-gate** for visual, layout and interaction.
- Lighthouse CI (perf/a11y budgets), ESLint fixed to zero errors, `tsc`, `modern-web-guidance` checks in the agent loop, link check.
- **GitHub Actions** on every PR to `version2`: install → lint → typecheck → unit → build → start → pixel-gate (Linux blocking) → e2e → Lighthouse. Add the Linear sync job (the `SIDE-xx` pattern).
- Vercel preview per PR, if enabled.

### Process

- spec-kit (`specs/`), constitution with TDD, `docs/` (ADRs, research, story map `.storymap.json` and exports), `.agents/skills/` (updated), `AGENTS.md`.
- The README covers only the website.

### Sync automations (outline)

1. **GitHub top-6 projects:**
   - Curated `content/projects/projects.yaml` (slug, repo, order, "why I built it" override, image) is the source of truth.
   - Fallback: auto top-6 by `pushed_at` or a `portfolio` topic.
   - A scheduled Action (or `pnpm sync:github`) pulls repo metadata plus README into `content/projects/<slug>/README.md` and opens a PR. Optionally Next ISR revalidates live stars/updated data.
   - **Candidates today by recent activity:** Canadian-Open-Data-Agentic-Platform (+ MCP-Server), codiagram-studio, eval-tools-for-agents, not-the-ocarina-playing-simulator, sound-machine-generator, companion, skills, nudgenode. The final pick and the "why" come from Cody and Jobber.
2. **LinkedIn posts via pos-t-er:** LinkedIn has no practical public API for reading personal posts. pos-t-er (which has LinkedIn access) exports each post to `content/articles/<date>-<slug>.md` (front-matter `source: linkedin`, `canonical`, `linkedinUrl`) through a PR. In reverse, a new site article triggers pos-t-er to publish a LinkedIn post linking back. The front page shows the latest 3, without dates.
3. **Experience from Jobber:** Jobber maintains `content/experience/experience.yaml` (roles, results-first achievements with metrics, skills, project cross-refs, media) derived from the master resume. Jobber opens PRs, and the site renders the timeline. The CV PDF could be generated from the same file later.
4. **Linear:** PR body `SIDE-xx` keys move the status (In Review → Approved). Specs link to stories. A status-update digest per milestone is optional.
5. **Profile README:** an Action renders `neobenjax/neobenjax/README.md` from the same yaml files.

## 11. Two creative proposals (different objectives)

### A. "Story Mode": objective is to make visitors feel who Benjamin is (memorability, emotion)

- **The game:** the site is a playable story, with the visitor as "Player 2".
  - The page opens on a **console boot sequence**: agy-style commands type out, and the terminal "compiles" itself into the hero.
  - The hero is a monumental full name plus one value-proposition line, with LinkedIn and email CTAs.
  - Feeling Lucky works as a "re-roll the world" dice that swaps palette **and** typography with a view-transition wipe.
- **Projects:** "quests", each a Nano Banana scene in one consistent illustrated style with a "why I built it" one-liner.
- **Experience:** a scroll-driven **world map / level timeline**, "since the twenty tens", Mexico to Canada, with achievement unlocks (metrics) and an FPV-drone camera fly-through between eras.
- **About Me:** a "photo mode" gallery of snowboard, cycling, kayak and FPV adventures.
- **References:** rhythm-game timing for micro-interactions; immersive narrative games for pacing.
- **Risk:** heavier motion and performance budget, mitigated by reduced-motion and lazy WebGL.

### B. "Signal": objective is conversion and clarity for hiring managers, clients and collaborators in under 7 seconds

- **The page:** editorial and cinematic, but fast.
  - A monumental-type hero with the value proposition ("I turn business problems into tools people and apps actually use", draft and Jobber to tune), one CTA pair and the console as a **live build log** strip showing real recent commits and posts.
- **Projects:** "Problem → Why I built it → Result" panels with full-bleed illustration and a metric.
- **Experience:** a horizontal results timeline (charts, numbers, before/after) with case-study drill-downs.
- **Articles:** an index with source badges carried by typography, not chips.
- **Motion:** confined to transitions, scroll reveals and hover depth, inspired by Apple product pages, Linear.app and Vercel Ship-style storytelling.
- **Personalizer:** themes stay first-class, and Feeling Lucky is kept as the Easter egg.
- **Risk:** less "wow", but lower cost, and easier to make pass pixel-gate and Lighthouse.

Recommendation: build B's information architecture and data pipeline in M1–M2, layering A's signature moments (boot-sequence hero, re-roll transition, experience fly-through) as progressive enhancements. Pixel-gate references are made for both concepts at the front-page level before choosing.

## 12. Open questions for Benjamin (one round)

1. **GitHub access:**
   - Only `neobenjax` is a collaborator on the repo. Which GitHub account is "Cody's" for PR audits, and should it be invited with write/review rights? Or does Cody review as neobenjax (cursor/* branches)?
   - May we create `version2` from `main` (and fold in the `feature/version2-frontpage-research` notes)?
   - May we create the public `neobenjax/neobenjax` profile repo?
2. **Vercel:** are preview deployments on for non-main branches (`version2` and PRs)? Is there Deployment Protection, and if so, can you share a bypass token so pixel-gate and Lighthouse can hit previews? Otherwise CI tests a local `next start` only.
3. **Images:** for Nano Banana, should we use your Gemini API key (as a repo or Actions secret, or local only) or generate through Antigravity/agy? May illustrations depict a stylised you? If so, which photos can be references (the About Me photo or others)?
4. **Contact and CV:** which email goes on the site (`benjaminsz.work@gmail.com` as today, or a domain address)? Should the CV button keep `public/benjamin-cv.pdf` for now, or should Jobber produce a new one?
5. **Old content:** the finance-themed posts (000-welcome "Tax Minimization", 003) and the 9 theme presets (including FinTech Midnight as default). Should we keep, rewrite or archive them?
6. **Codiagram WebMCP:** the box has no browser, and you said no Playwright. Is it OK to pair through Antigravity on your Windows PC (you open the tab and run `npm run mcp`), or should I use a box browser session to pair? Also, may a `LINEAR_API_KEY` secret be added to the repo for the Linear sync Action?

## Blockers / access gaps summary

- `version2` branch missing. Creating it is reversible but needs a go-ahead.
- No CI in the repo, and ESLint has 21 errors to fix in M0.
- No second GitHub account with repo access for Cody's audits.
- Vercel preview status and protection unknown.
- Codiagram WebMCP needs a real browser plus a local MCP server, and there is no browser on the box.
- Nano Banana image access unknown.
- LinkedIn reading depends on pos-t-er, so it was not checked in this phase.
- Linear has no issue templates, and the SIDE milestones need restructuring (proposal above, not applied).
- `/api/theme/sync` writes files and will likely not persist on Vercel.
- Skills from the video (UI UX Pro Max, Impeccable, Vercel Web Design Guidelines): exact repo URLs and licences not yet verified.
