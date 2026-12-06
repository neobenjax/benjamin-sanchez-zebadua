# Implementation plan: Articles index with revamped older posts (SIDE-52)

**Spec**: [spec.md](./spec.md) | **Tasks**: [tasks.md](./tasks.md) | **Date**: 2026-12-05

**Stack**: Next.js 16 App Router, React 19, TypeScript 5, `gray-matter`, Vitest 4 + RTL, Playwright 1.65.1. Styles are tokens only.
**Constitution gates**: I test-first, III tokens only, V anti-slop + plain voice, VI honest content, VII a11y.

## Approach

- `content/articles/` is the one home for site-hosted articles. The older site posts that are ready (`002-digital-identity-infrastructure`, `003-intentionality-and-milestones`, `cn-cycle-2025`, `cn-cycle-2026`, `mutchmor-2025`) live there with a normalised front matter: `title`, `date`, `summary`, `source: site` (plus the older `description`, `category`, `tags`, `coverImage` fields, kept as they were).
- The revamp is restructure-only. Bodies and titles are untouched. The `summary` is drawn from each post's own text. Anything that needs Benjamin's words or facts is a question in `docs/content/open-questions.md` (Q-A1 to Q-A8).
- `loadArticleIndex(dir, linkedinCards)` in `src/lib/articles.ts` merges the markdown files with the LinkedIn cards from `src/data/posts.ts`, drops drafts and `authorship: needs-verification`, de-duplicates by `linkedinUrl` (so a LinkedIn import in SIDE-53 replaces its card), and sorts newest first.
- `/articles` renders one row per entry: date, source in plain type (`LinkedIn` or `This site`, no chips), title as the only link, and the summary. No images, no counts.
- Site-post rows link through `articleHref(slug)`. Until SIDE-53 ships `/articles/[slug]` it returns `/entry/<slug>` (the legacy renderer, which already serves `content/articles`). SIDE-53 changes that one function and adds the `/entry` redirect (FR-007).

## Files

- `src/lib/articles.ts`, `src/app/articles/page.tsx`, `src/app/articles/articles.css` (own file so the shared `v2.css` stays untouched).
- `content/articles/*.md` (front matter only; 002 and 003 moved from `content/posts/`).
- Tests: `src/test/v2/articlesIndex.test.ts`, `src/test/v2/pages.test.tsx`, `e2e/articles.spec.ts`, fixtures in `src/test/fixtures/articles-index/`.

## Not in this plan

- Article pages, local media, attribution and the LinkedIn link (SIDE-53).
- A report-only pixel-gate `articles` route (`blocking: false`, `maxDiff: 0.5`) is in this PR, same pattern as `/projects`. References are not committed yet; they should be copied from a later CI `actual.png` (D-046).
- Retired after Q-A1 and Q-A2: `001-vibecoding-workflow`, `000-welcome`, and `000-template` are deleted from the tree (D-047).

## Verification

- `pnpm ci:quality`, `pnpm build && pnpm test:e2e`. The pixel-gate home references are unchanged.
