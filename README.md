# benjaminsz.com

Source of [benjaminsz.com](https://benjaminsz.com), the personal site of Benjamin Sanchez Zebadua.

On the site:

- **Projects**: what I am building now, and why I built it.
- **Articles**: notes and findings from that work. I write here first and share on LinkedIn.
- **Experience** and **About**.
- **Theme personalizer** at [/theme-personalize](https://benjaminsz.com/theme-personalize): the whole site runs on design tokens (colour and typography). You can change them live, export them as a `design.md` file, or press the dice and let the site pick a new look.

## Run it locally

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm build && pnpm start
```

Content lives in `content/` as markdown. Themes live in `config/themes/` as `design.md` files.

## Built with

Next.js 16, React 19, TypeScript, Tailwind CSS 4, deployed on Vercel. Tested with Vitest, Playwright and [pixel-perfect-gate](https://github.com/neobenjax/eval-tools-for-agents/tree/main/tools/pixel-perfect-gate).

How the site is planned and built (specs, decisions, CI, agent notes) is documented in [docs/](docs/README.md).
