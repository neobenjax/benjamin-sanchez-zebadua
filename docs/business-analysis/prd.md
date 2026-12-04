# Product requirements (wishlist), benjaminsz.com v2

Source: Benjamin's brief to Fatha on 2026-12-04 (the "wishlist and product requirements") and his answers the same day. Paraphrased; quotes are his words.

## Goal

Update https://benjaminsz.com/ from the repo `neobenjax/benjamin-sanchez-zebadua` (Vercel) on branch `version2`. The site is for anyone who visits, even when he is not looking for a job: it should say "this guy put a lot of effort in and knows what he is doing", not "hire me", and it must not look like an AI slop website.

## Backbones (mandatory)

- Gemini Frontend Design skill (google-gemini/demolab).
- Modern Web Guidance (GoogleChrome/modern-web-guidance).
- Usable skills from the "UI design skills" video: UI UX Pro Max (design-system generation), Impeccable (critique/polish, AI-slop check), Vercel Web Design Guidelines (audit). See research/ref-youtube-ui-skills.md.
- His own tools: theme personalizer (`/theme-personalize`), pixel-perfect-gate (eval-tools-for-agents), codiagram-studio (story map), Spec Kit + TDD.

## Preserve and adapt

1. Theme personalizer: the whole redesign adheres to a design system customisable from `/theme-personalize` (colour palette and typography).
2. Feeling Lucky: a curious visitor clicks it and the whole site changes look.
3. Console animation: more profound, shows he likes coding.

## Must-haves

- Front page: minimalist; full name only in the nav (no Fintech Architect or finance); nav items link to pages, not anchors; hero with a strong, short value line in his voice and direct contact (LinkedIn, email; CV button later); live top 6 projects told as why he built them; latest 3 posts (no dates); simple footer with contact and the year.
- Pages: Projects (+ per-project README pages through his markdown transpiler), Articles (site-first, LinkedIn points back; old posts revamped as the oldest), Experience (from Jobber), About.
- Automations: GitHub top projects, LinkedIn posts via pos-t-er, experience via Jobber, Linear sync, GitHub profile README (`neobenjax/neobenjax`, approved).
- Process: Linear milestones tidied; user stories as a PO (description, DoR, DoD, Gherkin AC); story map in codiagram-studio first; Spec Kit + TDD; CI/CD guardrails so agents loop until green; pixel-perfect-gate for UI; MVP rounds with PRs into `version2` audited by Cody.
- Documentation: everything in the repo except the README, which describes the website.
- Target for round one: about 80% of the scope.

## Answers (2026-12-04)

- Tone: not "hire me"; Signal's 7-second clarity for the front page and Experience, Story Mode moments layered on top.
- Cody reviews with his own collaborator account (`benjaminszaiagent`).
- `neobenjax/neobenjax` profile repo: approved (scheduled for M4).
- Vercel previews: assume on.
- Illustrations: Antigravity only with his subscription, no API keys.
- Email: benjaminsz.work@gmail.com.
- Old posts: revamp into the new components as the oldest articles; front page shows the latest 3 LinkedIn posts.
- Codiagram and Linear sync: approved.

## Out of scope for round one

- Connecting Vercel or changing its settings.
- Publishing anything to LinkedIn automatically.
