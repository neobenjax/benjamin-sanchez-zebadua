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
