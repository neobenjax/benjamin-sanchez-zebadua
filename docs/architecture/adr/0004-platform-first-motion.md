# ADR-0004: Platform-first motion

- Status: Accepted (2026-12-04)
- Decision: View Transitions (theme wipe, page transitions), CSS scroll-driven animations (experience rail), `@starting-style`; framer-motion (already installed) only for gesture/interactive cases; GSAP or WebGL only if a story moment cannot be done otherwise, lazy-loaded, behind reduced-motion and save-data.
- Consequences: smaller JS, easier pixel-gate freezing, budgets kept.
