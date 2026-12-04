# ADR-0003: unified (remark/rehype) pipeline for READMEs and articles

- Status: Proposed (to confirm in M2 plan)
- Context: project pages render third-party READMEs; articles come from LinkedIn exports. react-markdown is used today.
- Decision: unified with remark-gfm, rehype-sanitize (strict schema), Shiki for code, link/image rewriting for READMEs; keep the fragment transpiler for page fragments.
- Consequences: safe HTML, consistent typography from tokens, build-time rendering.
