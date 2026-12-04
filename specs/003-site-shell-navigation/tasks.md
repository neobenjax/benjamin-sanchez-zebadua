# Tasks: Site shell: navigation and footer (SIDE-44, SIDE-49)

Order: every `test` task before the `impl` task it covers. `[decide]` items need Benjamin or Cody before merge.

- [x] **T301** [test] `frontPage.test.tsx` > SiteNav: full name link to `/`, `svg[data-mark="b"]`, links Projects/Writing/Personalize, no job title (us-008-ac1).
- [x] **T302** [impl] `src/components/v2/BMark.tsx` (single-path SVG + CSS accent node), `SiteNav.tsx` (skip link, two rows under 48rem, `aria-current` on the active link).
- [ ] **T303** [decide] us-008-ac2 says nav items are pages, not anchors. `/projects` and `/articles` do not exist until SIDE-50/52, so M1 ships anchors `/#projects` and `/#writing` (D-022, proposed). When SIDE-50/52 merge, switch the hrefs and the test.
- [x] **T304** [test] e2e `e2e/nav.spec.ts`: at 390px the nav does not overflow (`scrollWidth <= clientWidth`) and Tab reaches skip link, home, the 3 links and the lucky button in order (us-008-ac3).
- [x] **T305** [test] `frontPage.test.tsx` > SiteFooter: email/LinkedIn/GitHub/source links, max 5 links, "© 2026", no version claims (us-013-ac1).
- [x] **T306** [impl] `SiteFooter.tsx`; replace `HeaderFragment` with `SiteNav` in `layout.tsx`.
