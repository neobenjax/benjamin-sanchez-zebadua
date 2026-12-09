# Content sources and ownership

Raw inputs are kept outside this public repo (D-009). This file records who owns which facts and the rules that apply.

| Content | Owner | Format in repo (from M1) | Rules |
|---|---|---|---|
| Hero lines, voice | Jobber | `content/pages/home.md` | docs/design/voice-and-tone.md |
| Experience | Jobber | `content/experience/experience.yaml` (whole-file replaceable) | Exact titles; BBVA: Official title: Senior Software Developer (Oct 2019 – Oct 2024); acting Jr Tech Lead (~Mar 2020 – Feb 2022) and acting Tech Lead (May 2023 – Oct 2024); never retitled. (source: Jobber's master data); "Product Owner", never "Product Manager"; honest numbers only, unconfirmed items excluded; AI tools named: Google Gemini, GitHub Copilot; French: Introductory. The build fails with a readable message when the file breaks a rule (D-056). |
| CanData-MCP | Atlas | `content/projects/projects.yaml` entry + experience entry | In progress, not launched; no Vercel link; no user counts, no "4 hours vs 12 seconds", no token savings as measured; title "Project Lead & Solutions Architect"; AI agents wrote code against his requirements. |
| Personal projects | Cody | `content/projects/projects.yaml` | No licences; companion, nudgenode, skills and mindbubble why lines approved 2026-12-05 (Q-03, D-050) and shown in production; no mindbubble link; no Linear statuses. |
| LinkedIn posts | pos-t-er | `content/articles/<date>-<slug>.md` + local media | Published wording kept; local media only (licdn URLs expire); no engagement counts; Samir Ibrahim attributed on the 2026-10-21 quote post; 2026-11-17 post excluded; video not committed as-is. |
| Older site posts | Fatha (revamp) | `content/articles/` (oldest) | Finance-themed posts revamped to the new components; wording reviewed by Benjamin. |
| About page | Fatha (page copy and layout, site-native) | `src/data/about.ts` (the old `content/pages/about-me.md` is a v1 placeholder and is not used by `/about`) | Hobbies (snowboard, cycling, kayak, FPV, pets, games) are Benjamin-sourced: he supplies or confirms them; the six illustrations are approved and public (D-059). Nothing else about his life is added without his confirmation. Unconfirmed lines stay draft blocks hidden in production (D-057, Q-D1 and Q-D3 still pending). |
| CV | Jobber | `public/cv/<file>.pdf` + `SITE.cv` in `src/data/site.ts` | Nothing shows in the hero until a master CV exists (`status: todo`, D-058). |

## Initial latest 3 posts (front page, M1)

1. 2026-12-02 "Back in the twenty-tens" (pixel-perfect-gate)
2. 2026-11-30 "The first time we ran our own AI server through our exam, it scored 3 out of 15"
3. 2026-11-03 "Building an open-data MCP server is an empirical engineering discipline"

(2026-11-17 excluded until Q-06 is answered.)
