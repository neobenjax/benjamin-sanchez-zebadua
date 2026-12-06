# Tasks: Site shell: navigation and footer (SIDE-44, SIDE-49)

Order: every `test` task before the `impl` task it covers. `[decide]` items need Benjamin or Cody before merge.

- [x] **T301** [test] `frontPage.test.tsx` > SiteNav: full name link to `/`, `svg[data-mark="b"]`, route links Projects (`/projects`), Articles (`/articles`), Experience (`/experience`), About (`/about`) with `aria-current="page"` on active route, no `/#` anchors, no Writing/Personalize in nav, Feeling Lucky present, no job title (us-008-ac1, FR-002, FR-004).
- [x] **T302** [impl] `src/components/v2/BMark.tsx` (single-path SVG + CSS accent node), `SiteNav.tsx` (skip link, two rows under 48rem, `aria-current` on the active link).
- [x] **T303** [decide] Decided in D-038 (supersedes D-022): nav links go directly to real routes `/projects`, `/articles`, `/experience`, and `/about` per FR-002 and Benjamin's no-anchors rule; minimal M1 pages ship so Gate 3 has no dead hrefs (replaced in M2/M3), and Personalize moves to the footer.
- [x] **T304** [test] e2e `e2e/nav.spec.ts` and `e2e/pages.spec.ts`: at 390px the nav does not overflow (`scrollWidth <= clientWidth`) on `/` or the four route pages (including after Feeling lucky), Tab reaches skip link, home, Projects, Articles, Experience, About, and Feeling lucky in order, and clicking Projects navigates to `/projects` (us-008-ac2, us-008-ac3).
- [x] **T305** [test] `frontPage.test.tsx` > SiteFooter: email/LinkedIn/GitHub/Personalize/source links, max 5 links, "© 2026", approved end quote, no version claims (us-013-ac1).
- [x] **T306** [impl] `SiteFooter.tsx`; replace `HeaderFragment` with `SiteNav` in `layout.tsx`.
- [x] **T307** [test] `siteNavMenu.test.tsx` (button semantics, Escape and focus return, close on link and route change, outside press, DOM order, axe, nav hrefs are real routes, stylesheet contract) and `e2e/nav-menu.spec.ts` (390px keyboard flow, no layout shift, axe closed and open, 1440px one line, no-JS fallback); `e2e/nav.spec.ts` and `e2e/pages.spec.ts` open the menu when it is collapsed (SIDE-66, us-008-ac3).
- [x] **T308** [impl] Disclosure menu in `SiteNavLinks.tsx` and the nav block of `v2.css`; collapses only under 48rem when scripting is enabled, so no-JS visitors keep the link row (SIDE-66, D-052).
