<!-- Opening a content PR (experience or post)? Use `?template=content.md`. -->

## What and why

<!-- One or two sentences. -->

## Linear stories

<!-- e.g. Closes SIDE-12, SIDE-13 -->

## Spec

<!-- specs/NNN-feature/spec.md (and plan.md / tasks.md) -->

## Test-first evidence

- [ ] Tests were written first and failed (link the commit or paste the red run)
- [ ] Unit / component (Vitest + RTL + axe)
- [ ] E2E (Playwright) where flows change
- [ ] pixel-perfect-gate: routes, iterations used (max 5), final mismatch %

## Constitution checklist

- [ ] Tokens only (no raw colours or font literals)
- [ ] Voice lint / no em dashes / no unconfirmed facts
- [ ] a11y: keyboard, focus, reduced motion
- [ ] Decision log updated (docs/decision-log.md) if a decision was made

## Review

Reviewer: @benjaminszaiagent (Cody). Do not merge without review. Never merge to `main` without Benjamin's OK.
