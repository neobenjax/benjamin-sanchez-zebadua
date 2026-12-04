# ADR-0002: Design tokens are the only styling surface

- Status: Accepted (2026-12-04)
- Context: the personalizer and Feeling Lucky must restyle the whole site, including typography. v1 only wires 10 colour keys; fonts are hard-coded.
- Decision: OKLCH semantic colour tokens, typography and motion tokens generated from design.md; Tailwind v4 `@theme inline` mapping; legacy keys as aliases; lint check against raw colour literals in components.
- Consequences: every component restyles by tokens; presets keep working; pixel-gate references are taken under the locked default theme.
