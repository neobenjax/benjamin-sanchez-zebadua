# Static TTF fonts for Open Graph images

`next/og` (Satori) cannot parse WOFF2 variable fonts. These static TTF instances are generated once from the committed self-hosted OFL WOFF2 files in `src/fonts/` using `fonttools` (`instantiateVariableFont` at a fixed `wght` axis with `flavor=None`) so OG cards render with the Signal pairing without any runtime or build-time network request (SIDE-62).

| Family | File | Weight | Licence | sha256 | Source |
|---|---|---|---|---|---|
| Bricolage Grotesque | `bricolage-grotesque-latin-700.ttf` | 700 | [OFL-Bricolage-Grotesque.txt](../licenses/OFL-Bricolage-Grotesque.txt) | `cfff9614d6fc2de6044015aadf092f43e1a0411ac5d2e67544c8cc7e371cea8b` | `../bricolage-grotesque-latin-wght.woff2` (`wght=700`) |
| Public Sans | `public-sans-latin-400.ttf` | 400 | [OFL-Public-Sans.txt](../licenses/OFL-Public-Sans.txt) | `944497af93e87f292e25e56c67e202bc7c6837c76a1cf77f3c156605b70b7798` | `../public-sans-latin-wght.woff2` (`wght=400`) |
| JetBrains Mono | `jetbrains-mono-latin-400.ttf` | 400 | [OFL-JetBrains-Mono.txt](../licenses/OFL-JetBrains-Mono.txt) | `709a45730350264ceb56878dcb025ce40620ed9d34ad740dd51be9550dfb19bb` | `../jetbrains-mono-latin-wght.woff2` (`wght=400`) |
