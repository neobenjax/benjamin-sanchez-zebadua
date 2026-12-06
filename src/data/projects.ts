/**
 * Front page project index (SIDE-47). Replaceable data file.
 * Sources: Cody's projects.md and Atlas's cod.md (Dec 4, 2026). Content rules:
 * - no licences; COD is "In progress" and its hosted site is not linked;
 * - mindbubble has no public repo link (404);
 * - "why" lines Cody marked as inferred are flagged whyDraft and shown as draft (Q-02).
 * Order and selection are open question Q-01. A GitHub fallback (SIDE-58) fills
 * `updated` at build time when GITHUB data is available; nothing here is fetched at runtime.
 */
export interface Project {
  id: string;
  name: string;
  why: string;
  whyDraft?: boolean;
  /**
   * Optional site-side summary for the project page (SIDE-51), for repos whose README is thin.
   * Written from what the repo itself supports, never from invented results. Not rendered yet.
   */
  summary?: string;
  status: 'In progress' | 'Shipped v0.1.0' | 'Early stage' | 'Planning' | 'Archived';
  stack: string[];
  href?: string;
}

export const TOP_PROJECTS: Project[] = [
  {
    id: 'candata-mcp',
    name: 'CanData-MCP (Canadian Open Data Agentic Platform)',
    why: 'Canada publishes good public data, but each source has its own API and quirks. I wanted AI agents to pull real Canadian figures from the source and cite where every number came from.',
    status: 'In progress',
    stack: ['FastMCP', 'DuckDB', 'LangGraph'],
    href: 'https://github.com/neobenjax/Canadian-Open-Data-Agentic-Platform',
  },
  {
    id: 'eval-tools-for-agents',
    name: 'eval-tools-for-agents (pixel-perfect-gate)',
    why: 'Coding agents will say a UI is done when it is not. I wanted a check the agent cannot argue with, so it loops until the page matches the design.',
    status: 'Shipped v0.1.0',
    stack: ['Node', 'Playwright', 'pixelmatch'],
    href: 'https://github.com/neobenjax/eval-tools-for-agents',
  },
  {
    id: 'companion',
    name: 'companion',
    why: 'I wanted a Windows companion for meetings: local transcription, screenshots and AI research on that material, in one always-on-top window.',
    whyDraft: true,
    status: 'In progress',
    stack: ['TypeScript', 'Python', 'faster-whisper'],
    href: 'https://github.com/neobenjax/companion',
  },
  {
    id: 'nudgenode',
    name: 'nudgenode',
    why: 'I wanted a posture app that runs on the phone itself, with no cloud video, and gives a nudge before the habit sets in.',
    whyDraft: true,
    status: 'Early stage',
    stack: ['Kotlin', 'MediaPipe'],
    href: 'https://github.com/neobenjax/nudgenode',
  },
  {
    id: 'skills',
    name: 'skills',
    why: 'I wanted one shared library of agent skills that I and my bots can reuse, instead of each bot carrying its own copy.',
    whyDraft: true,
    status: 'In progress',
    stack: ['Agent skills', 'Markdown'],
    href: 'https://github.com/neobenjax/skills',
  },
  {
    id: 'mindbubble',
    name: 'mindbubble',
    why: 'I wanted a native Kotlin app for focus, with less distraction from social media.',
    whyDraft: true,
    status: 'Planning',
    stack: ['Kotlin'],
  },
];
