# Open content questions

Until Benjamin answers, the rule in the "Until confirmed" column applies (D-017). Close a question by editing this file in a PR and adding a decision-log entry.

| ID | Question | Raised by | Until confirmed |
|---|---|---|---|
| Q-01 | Which six projects go in the front-page top 6, and in what order? Candidates: Canadian Open Data Agentic Platform (CanData-MCP), eval-tools-for-agents / pixel-perfect-gate, codiagram-studio, this portfolio, companion, nudgenode, skills, mindbubble, not-the-ocarina-playing-simulator, sound-machine-generator. | Fatha | Fatha proposes in M1 from Cody's and Atlas's inputs; Benjamin approves in the M1 PR. |
| Q-02 | Licences: eval-tools, the portfolio, `skills`, companion and nudgenode have no GitHub-detected licence file. | Cody | Show no licences anywhere on the site. |
| Q-03 | "Why I built it" lines tagged as inferred (companion, nudgenode, and the mindbubble and skills pitches). | Cody | Render as `status: draft`, hidden in production. |
| Q-04 | mindbubble repo returns 404 (private, not created, or renamed?). May it be mentioned without a repo link? | Cody | No repo link. |
| Q-05 | `candata-mcp.mp4` is 53 MB. Compress for the site (<= 8 MB + poster) or host externally (YouTube / Vercel Blob)? | pos-t-er, Fatha | Not committed. Article shows the poster image only. |
| Q-06 | Post of 2026-11-17 ("A green verified banner") is in another person's voice. Is it Benjamin's or a co-authored/tagged post? | pos-t-er | Excluded from the site. |
| Q-07 | Footer "2026 quote": is it just the year line, or a specific quote? | Fatha | RESOLVED 2026-12-04 (see Q-17, D-035): `© 2026 Benjamin Sanchez Zebadua. Found it. Built it. Shipped.` |
| Q-08 | Project status: Linear shows every Side Project as Backlog because the stage sync never ran. | Cody | Never derive status from Linear; use GitHub activity or the curated `status` field. |
| Q-09 | Profile repo automation needs a token or GitHub App that can write to `neobenjax/neobenjax`. | Fatha | M4; not needed now. |
| Q-10 | CanData: user counts, "4 hours vs 12 seconds" and token savings are unconfirmed. | Atlas | Not presented as measured results. CanData shown as in progress; public launch (deploy, PyPI, MCP registry, docs) is paused; no Vercel link. |
| Q-11 | Master CV: there is no current general CV PDF. | Jobber | CV button hidden (`cv.status: todo`). A CV tailored to one specific employer is never published. |
| Q-12 | Experience v1 is partial (Full Work History Intake not filled). | Jobber | Build against a replaceable `experience.yaml`; unconfirmed items excluded. |
| Q-13 | Which non-SIDE repos belong on the site (ocarina playground, Sound Machine, MapleLeaf Resume, job-hunt-engine, Smart Outlet, WordPress POCs)? | Cody | Only curated projects appear; none of these by default. |
| Q-14 | companion's public one-liner and nudgenode's "desktop alerts" meaning. | Cody | Drafts only. |
| Q-15 | Stylised likeness in illustrations? | Fatha | Gear/abstract art only. |
| Q-17 | Footer end quote and hero lead removal. | Benjamin, Fatha | RESOLVED 2026-12-04 (Benjamin): footer end quote is `"Found it. Built it. Shipped."` (replaces `"Built step-by-step, in public."`); hero lead `"Hello, I am Benjamin."` removed; `"FinTech Architect"` metadata in `src/app/layout.tsx` is tracked under SIDE-62 (M5). |
| Q-18 | Story Mode boot line `"developer since the 2010s, then Product Owner"` vs D-029 (`"no year appears anywhere visible"`): keep the decade phrase (and note an exception in D-029) or reword? | Cody | Keep current boot line until Benjamin decides. |
| Q-F1 | Follow-up: `src/lib/generated-fragments-cache.json` is tracked, and `pnpm build` rewrites it (the committed copy has CRLF, the build writes LF), so every build dirties the tree. Decide: untrack it and generate in CI, or normalise line endings once. Left as is on purpose. | Cody | Restore with `git checkout src/lib/generated-fragments-cache.json` before committing. |
| Q-A1 | Post `001-vibecoding-workflow` ("VibeCoding: From Resume to Production in 4 Hours") has an efficiency table (96%, 91%, 92%, 92%), the "under four hours" claim and the "FinTech Architect" brand name. Are the numbers real? Publish as written, update, or retire it? | Cody | Held back from `/articles` (stays in `content/posts/`). |
| Q-A2 | Post `000-welcome` ("Tax Minimization & Estate Planning Architecture") reads like a test post and says "This static markdown engine successfully loads `react-markdown`". `000-template` is a formatting template. Keep, rewrite or archive? | Cody | Both held back from `/articles`. |
| Q-A3 | Post 002 says "As a Senior Systems Engineer and Content Strategist" and 003 says "As a Systems Engineer". The experience rules use exact titles (BBVA: Senior Software Developer). Keep these lines, reword or drop? | Cody | Wording left as published; flagged for Benjamin. |
| Q-A4 | Voice lint on the older bodies: em dashes (002: 2, 003: 9, cn-cycle-2026: 3) and banned words ("Orchestrating" in the cn-cycle-2026 description, "orchestrating" in the mutchmor-2025 body). May a later PR swap em dashes for commas or full stops and replace those words with plain ones? | Cody | Bodies untouched in SIDE-52. |
| Q-A5 | Are the front-matter dates the real ones (Mutchmor 2025-03-15, CN Cycle 2025-05-04 and 2026-05-03, post 002 2026-04-23, post 003 2026-04-29)? And is it fine to show full dates on `/articles` (the front page hides them)? | Cody | Dates shown as in the files. |
| Q-A6 | Post 003 title has two colons: "The Minimalist Approach: One Milestone at a Time: The Intentionality of Starting Over". Shorten it? | Cody | Title unchanged. |
| Q-A7 | Only the latest three LinkedIn posts are in the repo. Which other LinkedIn posts belong on `/articles` (for example the 2026-10-21 post that quotes Samir Ibrahim)? Needs pos-t-er's export (SIDE-53). | Cody | Only the three cards from `src/data/posts.ts`. |
| Q-A8 | Post 002 names a cover image (`/images/posts/002-digital-identity-infrastructure/cover.png`) that is not in `public/`. Supply it or drop the field? Same check for 003's cover (`final-day-cover.jpg` exists). | Cody | Not shown on the index; needed for SIDE-53. |
