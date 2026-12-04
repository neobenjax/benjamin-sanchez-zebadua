/**
 * Build console lines (SIDE-46). Real, verifiable activity only; each line links to
 * its source on GitHub. Static data so screenshots are deterministic; SIDE-58 will
 * regenerate this file from the GitHub API at build time.
 */
export interface ConsoleLine {
  repo: string;
  text: string;
  kind: 'ok' | 'run' | 'info';
  source: string;
}

export const CONSOLE_LINES: ConsoleLine[] = [
  {
    repo: 'benjamin-sanchez-zebadua',
    kind: 'run',
    text: 'v2 front page: tokens, type, nav, hero, projects, writing',
    source: 'https://github.com/neobenjax/benjamin-sanchez-zebadua/pulls',
  },
  {
    repo: 'benjamin-sanchez-zebadua',
    kind: 'ok',
    text: 'foundations PR #2: lint, unit, e2e, a11y and pixel gate in CI',
    source: 'https://github.com/neobenjax/benjamin-sanchez-zebadua/pull/2',
  },
  {
    repo: 'Canadian-Open-Data-Agentic-Platform',
    kind: 'ok',
    text: 'ten pull requests reviewed and merged in one day while finishing the core',
    source: 'https://github.com/neobenjax/Canadian-Open-Data-Agentic-Platform/pulls?q=is%3Apr+is%3Amerged+merged%3A2026-12-04',
  },
  {
    repo: 'eval-tools-for-agents',
    kind: 'ok',
    text: 'pixel-perfect-gate v0.1.0 on main (8ccb3e1)',
    source: 'https://github.com/neobenjax/eval-tools-for-agents/commit/8ccb3e1',
  },
  {
    repo: 'eval-tools-for-agents',
    kind: 'info',
    text: 'optional Claude Code harness support merged (PR #29)',
    source: 'https://github.com/neobenjax/eval-tools-for-agents/pull/29',
  },
];
