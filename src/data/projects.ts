/**
 * Front page project index (SIDE-47). Replaceable data file.
 * Sources: Cody's projects.md and Atlas's cod.md (Dec 4, 2026). Content rules:
 * - no licences; COD is "In progress" and its hosted site is not linked;
 * - mindbubble has no public repo link (404);
 * - "why" lines for companion, nudgenode, skills and mindbubble were approved by Benjamin on 2026-12-05 (Q-03, D-048) and are shown in production.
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
    why: 'Meetings move fast, and notes, screenshots and follow-up questions end up scattered. This keeps them together in one small window that stays on top while I work.',
    status: 'In progress',
    stack: ['TypeScript', 'Python', 'faster-whisper'],
    href: 'https://github.com/neobenjax/companion',
  },
  {
    id: 'nudgenode',
    name: 'nudgenode',
    why: 'Bad posture builds up slowly, and most of us only notice once it hurts. This app is built to watch posture on the phone itself, so video stays private, and to nudge early.',
    status: 'Early stage',
    stack: ['Kotlin', 'MediaPipe'],
    href: 'https://github.com/neobenjax/nudgenode',
  },
  {
    id: 'skills',
    name: 'skills',
    why: 'Some tasks kept coming back: organizing notes, converting documents, tailoring job applications. I wrote each one down once as a reusable skill, so an AI agent can follow it instead of starting from scratch.',
    status: 'In progress',
    stack: ['Agent skills', 'Markdown'],
    href: 'https://github.com/neobenjax/skills',
  },
  {
    id: 'mindbubble',
    name: 'mindbubble',
    why: 'Social media makes it hard to stay focused. Still in planning, this is meant to be a phone app that helps people protect their attention.',
    status: 'Planning',
    stack: ['Kotlin'],
  },
];
