# ADR-0001: Keep Next.js 16 + Tailwind v4 on Vercel

- Status: Accepted (2026-12-04)
- Context: v1 runs on Next.js 16.2 App Router, React 19.2, Tailwind 4, with a markdown fragment transpiler and a working theme personalizer; 41 tests pass. gemini-frontend-design says to respect the existing framework and tokens; modern-web-guidance is platform-first and framework-neutral.
- Decision: keep the stack; modernise inside it (tokens v2, unified pipeline, platform motion).
- Consequences: no rewrite risk; personalizer preserved; ISR available for live GitHub data. Astro 5 (lighter) rejected because it means rewriting the personalizer and transpiler.
