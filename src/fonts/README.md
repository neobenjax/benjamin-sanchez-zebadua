# Self-hosted fonts

These woff2 files are loaded by `src/app/fonts.ts` with `next/font/local`. Nothing downloads a font at build time or at runtime (SIDE 69, D-043). Do not import `next/font/google`; `src/test/SelfHostedFonts.test.ts` fails if anyone does.

## What is here

Each file is the **latin** subset that Google Fonts serves for the family, byte for byte. They are the same files `next/font/google` downloaded before, fetched with the same request headers `next/font` uses, so the sha256 values below match the files in earlier `next build` output. We did not edit, rename, re-compress or re-subset them.

| Family | File | Weights | Licence | sha256 | Source |
|---|---|---|---|---|---|
| Bricolage Grotesque | `bricolage-grotesque-latin-wght.woff2` | 200-800 (variable) | [OFL-Bricolage-Grotesque.txt](licenses/OFL-Bricolage-Grotesque.txt) | `4fd48b2c1ab27220e71f15f990550261b35245c3bdfd8d8025b4bdac0459ee2d` | https://fonts.gstatic.com/s/bricolagegrotesque/v9/3y9H6as8bTXq_nANBjzKo3IeZx8z6up5BeSl5jBNz_19PpbpMXuECpwUxJBOm_OJWiawA1XphjhQYg.woff2 |
| Figtree | `figtree-latin-wght.woff2` | 300-900 (variable) | [OFL-Figtree.txt](licenses/OFL-Figtree.txt) | `8330490a01c60c196eae00b823de8102275aaa5862e7b76a7af21b8745338928` | https://fonts.gstatic.com/s/figtree/v9/_Xms-HUzqDCFdgfMm4S9DaRvzig.woff2 |
| Fraunces | `fraunces-latin-wght.woff2` | 100-900 (variable) | [OFL-Fraunces.txt](licenses/OFL-Fraunces.txt) | `88e17be075f1be50ab67b057b99e3701b828f44ed28f9452df6c02645bb0cba9` | https://fonts.gstatic.com/s/fraunces/v38/6NUu8FyLNQOQZAnv9bYEvDiIdE9Ea92uemAk_WBq8U_9v0c2Wa0K7iN7hzFUPJH58nib14c7qv8oRcTn.woff2 |
| IBM Plex Mono | `ibm-plex-mono-latin-400.woff2` | 400 | [OFL-IBM-Plex.txt](licenses/OFL-IBM-Plex.txt) | `52de70091213c9eab340e2a7ac59e7b6b2b94e089bf69ef38479b22cfde4274c` | https://fonts.gstatic.com/s/ibmplexmono/v23/-F63fjptAgt5VM-kVkqdyU8n1i8q131nj-o.woff2 |
| IBM Plex Mono | `ibm-plex-mono-latin-600.woff2` | 600 | [OFL-IBM-Plex.txt](licenses/OFL-IBM-Plex.txt) | `5b7716398b823c97f0553b4d0d45bdba9b8a6efe73c429d3fc1cbceadd64adb0` | https://fonts.gstatic.com/s/ibmplexmono/v23/-F6qfjptAgt5VM-kVkqdyU8n3vAOwlBFgsAXHNk.woff2 |
| IBM Plex Sans | `ibm-plex-sans-latin-wght.woff2` | 400 and 600 (one variable file) | [OFL-IBM-Plex.txt](licenses/OFL-IBM-Plex.txt) | `056e4e2459f57a0033c8c9c844ff19d6e42ac8602027803d4345823bcc939818` | https://fonts.gstatic.com/s/ibmplexsans/v23/zYXzKVElMYYaJe8bpLHnCwDKr932-G7dytD-Dmu1syxeKYbSB4Zh.woff2 |
| Instrument Serif | `instrument-serif-latin-400.woff2` | 400 | [OFL-Instrument-Serif.txt](licenses/OFL-Instrument-Serif.txt) | `60c06664b5a95c7de6cc3e00d1f9034d78bd1e40b564016b241674449a067d4d` | https://fonts.gstatic.com/s/instrumentserif/v5/jizBRFtNs2ka5fXjeivQ4LroWlx-6zUTjnTLgNs.woff2 |
| JetBrains Mono | `jetbrains-mono-latin-wght.woff2` | 100-800 (variable) | [OFL-JetBrains-Mono.txt](licenses/OFL-JetBrains-Mono.txt) | `1e06740a02a443fb7f3eeda8fcaa685a0f6c620e3f01e6666e847295469ce3ad` | https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbV2o-flEEny0FZhsfKu5WU4xD7OwGtT0rU.woff2 |
| Public Sans | `public-sans-latin-wght.woff2` | 100-900 (variable) | [OFL-Public-Sans.txt](licenses/OFL-Public-Sans.txt) | `c1b6da516e0062e9c2f341b3a51dd2d621d946da72f06c6cfe05fd9d2dd8622d` | https://fonts.gstatic.com/s/publicsans/v21/ijwRs572Xtc6ZYQws9YVwnNGfJ7QwOk1.woff2 |
| Source Sans 3 | `source-sans-3-latin-wght.woff2` | 200-900 (variable) | [OFL-Source-Sans-3.txt](licenses/OFL-Source-Sans-3.txt) | `587435ca9d90732b8c1ce4958222c6ad3ade2b875500188e1d318efbcb61f4c5` | https://fonts.gstatic.com/s/sourcesans3/v20/nwpStKy2OAdR1K-IwhWudF-R3w8aZejf5Hc.woff2 |

## Licences

Every family is licensed under the SIL Open Font License 1.1 (OFL). The licence texts are copied unchanged from the [google/fonts](https://github.com/google/fonts) repository (`ofl/<family>/OFL.txt`) into `licenses/`, next to the fonts. IBM Plex Sans and IBM Plex Mono share one text. The OFL allows using, embedding and redistributing the fonts, including in a website, if the copyright notice and licence text travel with them. They do. Do not sell the fonts on their own, and do not modify them and keep the Reserved Font Names ("Plex" for IBM Plex, "Source" for Source Sans 3). If you ever need to edit a file (for example re-subset it), check that family's OFL first.

## Subsets

Only the latin subset is shipped, which is what the site renders today. The Google CSS also listed latin-ext, vietnamese, cyrillic and greek files; `next/font/local` cannot split one family by `unicode-range`, and the site content (checked on 2026-12-04) uses no character outside the latin subset that any of these fonts would draw. Characters outside it, such as an arrow or an emoji, were already drawn by the system font before this change. If new content needs another script, add that subset file and a second `localFont` entry deliberately.

## Fallback fonts

`next/font/local` generates the metric-adjusted fallback font (`size-adjust`, `ascent-override`, `descent-override`) from the file itself, as `next/font/google` did from Google's published metrics. The numbers are close but not identical, so the brief flash before a font loads can differ by a few percent in width. Serif families use `Times New Roman` as the fallback base; the rest use `Arial`.

## Adding or updating a font

1. Fetch the latin woff2 from the Google Fonts CSS API (`https://fonts.googleapis.com/css2?family=...&display=swap`) with the same User-Agent `next/font` sends, or take it from the family's official release.
2. Save it here as `<family>-latin-<wght|weight>.woff2`, copy the OFL text from google/fonts into `licenses/`, and add a row above.
3. Register it in `src/app/fonts.ts`. Keep the CSS variable name.
4. Run `pnpm build`. If home renders differently, refresh the pixel references only through `docs/qa/pixel-gate-references.md`.
