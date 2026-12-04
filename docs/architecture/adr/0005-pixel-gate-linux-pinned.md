# ADR-0005: pixel-perfect-gate pinned, Linux is the bar

- Status: Accepted (2026-12-04)
- Decision: run eval-tools-for-agents at `2ce8c75` (main `2ce8c75febb20b3e9182ef07d64b3dc39429869b`, bumped by D-040; Chromium 1.65.1) on `ubuntu-latest` against `next start`; references captured on the same setup; fonts self-hosted; dynamic areas masked or frozen via deterministic mode. Report-only until the first v2 references land (D-011).
- Consequences: deterministic visual gate; Windows screenshots are informative only; gate fixes go to Cody.
