# Architecture overview

```
content/ (markdown + yaml, owned by people/bots)      config/themes/*.md, currentdesigntheme.md
   |  pages, articles, projects, experience, console      |  design.md (colour + typography)
   v                                                      v
src/lib loaders (Zod-validated, M1)              scripts/transpile-current-theme.mjs
   |                                                      |  CSS custom properties (tokens)
   v                                                      v
Next.js 16 App Router (RSC, SSG/ISR)  <---- Tailwind v4 @theme inline ----  tokens
   |  routes: /, /projects, /projects/[slug], /articles, /articles/[slug], /experience, /about, /theme-personalize
   v
Vercel (production = main, preview = version2 only; PR builds skipped, D-040)

Automations (GitHub Actions): CI gates; GitHub projects sync (PR); Linear sync; profile README; linkedin-teaser issues.
Bots: Jobber (experience PRs), pos-t-er (articles PRs, LinkedIn drafts), Cody (reviews), Atlas (CanData facts).
```

## Key choices

- Markdown-first content with Benjamin's fragment transpiler kept; rendering moves to unified (remark/rehype) + rehype-sanitize + Shiki for READMEs and articles (ADR-0003).
- Tokens are the only styling surface (ADR-0002).
- External data (GitHub) fetched at build time with committed snapshots as fallback; no client-side GitHub calls.
- Private assets (such as the CV PDF in `private/cv/`) are kept outside `public/` and served only through guarded API routes (`POST /api/cv`) included via `outputFileTracingIncludes`.
- Theme persistence stays in `localStorage` with an inline pre-paint script. Saving themes on Vercel is export/PR-based because the serverless filesystem is read-only (the current `/api/theme/sync` writes files and only works in local dev).
- Motion is platform first: View Transitions, scroll-driven animations, `@starting-style`; framer-motion only where needed (ADR-0004).

## Stack (2026-12)

Next.js 16.2, React 19.2, TypeScript 5, Tailwind CSS 4, pnpm 10, Vitest 4 + RTL + vitest-axe, Playwright 1.65.1 + @axe-core/playwright, pixel-perfect-gate 0.1.0, Spec Kit 1.4.7, GitHub Actions, Vercel.
