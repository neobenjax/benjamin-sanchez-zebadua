# Implementation plan: Articles index with revamped older posts (SIDE-52)

**Spec**: [spec.md](./spec.md) | **Tasks**: [tasks.md](./tasks.md) | **Date**: 2026-12-05

**Stack**: Next.js 16 App Router, React 19, TypeScript 5, `gray-matter`, Vitest 4 + RTL, Playwright 1.65.1. Styles are tokens only.
**Constitution gates**: I test-first, III tokens only, V anti-slop + plain voice, VI honest content, VII a11y.

## Approach

- `content/articles/` is the one home for site-hosted articles. The older site posts that are ready (`002-digital-identity-infrastructure`, `003-intentionality-and-milestones`, `cn-cycle-2025`, `cn-cycle-2026`, `mutchmor-2025`) live there with a normalised front matter: `title`, `date`, `summary`, `source: site` (plus the older `description`, `category`, `tags`, `coverImage` fields, kept as they were).
- The revamp is restructure-only. Bodies and titles are untouched. The `summary` is drawn from each post's own text. Anything that needs Benjamin's words or facts is a question in `docs/content/open-questions.md` (Q-A1 to Q-A8).
- `loadArticleIndex(dir, linkedinCards)` in `src/lib/articles.ts` merges the markdown files with the LinkedIn cards from `src/data/posts.ts`, drops drafts and `authorship: needs-verification`, de-duplicates by `linkedinUrl` (so a LinkedIn import in SIDE-53 replaces its card), and sorts newest first.
- `/articles` renders one row per entry: date, source in plain type (`LinkedIn` or `This site`, no chips), title as the only link, and the summary. No images, no counts.
- Site-post rows link through `articleHref(slug)`. It returned `/entry/<slug>` (the legacy renderer) until SIDE-53 changed that one function to `/articles/<slug>` and added the `/entry` redirect (FR-007, D-048).

## Files

- `src/lib/articles.ts`, `src/app/articles/page.tsx`, `src/app/articles/articles.css` (own file so the shared `v2.css` stays untouched).
- `content/articles/*.md` (front matter only; 002 and 003 moved from `content/posts/`).
- Tests: `src/test/v2/articlesIndex.test.ts`, `src/test/v2/pages.test.tsx`, `e2e/articles.spec.ts`, fixtures in `src/test/fixtures/articles-index/`.

## Not in this plan

- Article pages, local media and the LinkedIn link: see the SIDE-53 section below.
- A report-only pixel-gate `articles` route (`blocking: false`, `maxDiff: 0.5`) is in this PR, same pattern as `/projects`. References are not committed yet; they should be copied from a later CI `actual.png` (D-046).
- Retired after Q-A1 and Q-A2: `001-vibecoding-workflow`, `000-welcome`, and `000-template` are deleted from the tree (D-047).

## Verification

- `pnpm ci:quality`, `pnpm build && pnpm test:e2e`. The pixel-gate home references are unchanged.

# Implementation plan: Article page with local media and canonical link (SIDE-53)

## Approach

- `getArticle(slug)` and `listArticleSlugs()` in `src/lib/articles.ts` read `content/articles/` with the same rules as the index (no drafts, no `authorship: needs-verification`, a date is required) and the hardened `gray-matter` engines. The slug must match `^[A-Za-z0-9][A-Za-z0-9_-]*$` before any file is read. `coverImage` must be a local `/images/...` path and `linkedinUrl` must be an https `linkedin.com` URL, or the field is dropped.
- `/articles/[slug]` (`dynamicParams = false`) renders `ArticleView` in the v2 shell: a back link, category, title, description, optional cover, the markdown body and, when the post has one, a link to its LinkedIn version. No date, no `<time>`, no tags, no counts.
- Images come from `public/` only (the build test checks every image and cover exists with a `.webp` twin). Markdown HTML is not enabled. A cover without `coverAlt` is decorative (empty alt) instead of an invented description.
- Metadata: relative canonical `/articles/<slug>` (resolved by `metadataBase`), Open Graph `article` with a local image (cover, else the first body image, else the site default `/og-image.png`), and `twitter` repeating that image.
- `/entry/<slug>` for article slugs is a 308 from `redirects()` in `next.config.ts`, built from `listArticleSlugs()`. `/insights` is a 308 to `/articles` in the same `redirects()` (D-049); its report-only gate route, smoke route and a11y ratchet entry are removed.
- Report-only pixel-gate route `article-002` (one article page). The e2e spec lists it in `GATED_ARTICLE_PATHS`, which the gate config test reads.

## Files

- `src/lib/articleHref.ts`, `src/lib/articles.ts`, `src/components/v2/ArticleView.tsx`, `src/app/articles/[slug]/page.tsx`, `src/app/articles/[slug]/article-page.css`, `next.config.ts`, `src/components/CommunityEngagement.tsx`, `src/app/entry/[slug]/page.tsx`.
- Tests: `src/test/v2/articlePage.test.tsx`, `src/test/v2/entryRedirect.test.ts`, `src/test/v2/communityEngagementLinks.test.tsx`, `e2e/article-page.spec.ts`, `scripts/pixel-gate/config.test.mjs`, fixtures in `src/test/fixtures/article-page/`.

## Not in this plan

- Video and a generated poster frame (Q-05): no current post has a video.
- Quote attribution markup (Q-B2): no current post quotes a named person.
- Nav and header changes (SIDE-66), deleting the unreachable `src/app/insights/page.tsx`, and a tag filter on `/articles` (Q-B4).
