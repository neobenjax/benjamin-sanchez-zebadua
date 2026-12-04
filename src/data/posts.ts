/**
 * Latest 3 LinkedIn posts for the front page (SIDE-48). Replaceable data file.
 * Source: pos-t-er export (Dec 4, 2026). Rules: no dates, no engagement counts,
 * exclude 2026-11-17 (written in another person's voice, Q-06), local images only
 * (licdn URLs expire). When articles live on the site (SIDE-53), `url` switches to
 * the article and LinkedIn becomes the teaser (site-first, SIDE-54).
 */
export interface PostCard {
  id: string;
  title: string;
  excerpt: string;
  url: string;
  image?: { src: string; alt: string };
}

export const LATEST_POSTS: PostCard[] = [
  {
    id: '2026-12-02-pixel-perfect-gate',
    title: 'An agent can generate a page in seconds, but "looks about right" is not the same as "matches the design."',
    excerpt:
      'So I am building eval tools for agents. The first one is pixel-perfect-gate: it compares the reference with what the agent built, and the agent keeps fixing until the diff is under your threshold.',
    url: 'https://www.linkedin.com/feed/update/urn:li:activity:7533999045195784193/',
    image: { src: '/writing/pixel-perfect-gate.webp', alt: 'Infographic of the pixel-perfect-gate loop' },
  },
  {
    id: '2026-11-30-ai-server-exam',
    title: 'The first time we ran our own AI server through our exam, it scored 3 out of 15',
    excerpt:
      'Fifteen questions about Greater Toronto housing, each answer checked against Statistics Canada and the Bank of Canada. After we added tools for finding tables and clearer errors, the rerun got 11 correct, 4 partly right and no invented figures.',
    url: 'https://www.linkedin.com/feed/update/urn:li:activity:7533216592856449024/',
    image: { src: '/writing/ai-server-exam.webp', alt: 'Exam results chart for CanData-MCP' },
  },
  {
    id: '2026-11-03-open-data-mcp-server',
    title: 'Building an open-data MCP server is an empirical engineering discipline, not a prompt trick',
    excerpt:
      'A single Statistics Canada table can be 161 MB. You cannot feed that into a model every time someone asks a question, so Sprint 2 used DuckDB and Arrow to slice it on our side and return a small citation envelope.',
    url: 'https://www.linkedin.com/feed/update/urn:li:activity:7523482015384666112/',
    image: { src: '/writing/open-data-mcp-server.webp', alt: 'Video cover from the CanData-MCP Sprint 2 demo' },
  },
];
