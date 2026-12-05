/**
 * Self-hosted font families for the vetted pairings (FR-008, src/lib/tokens.ts).
 *
 * The woff2 files are committed under `src/fonts/` and loaded with `next/font/local`,
 * so neither `next build` (CI, Vercel) nor the browser contacts a font CDN
 * (deterministic for pixel-perfect-gate; SIDE-69, D-043). Do not switch back to the
 * Google flavour of next/font: a unit test guards it. Provenance and licences are in
 * `src/fonts/README.md`.
 *
 * Only the default "signal" pairing is preloaded.
 */
import localFont from 'next/font/local';

const bricolage = localFont({
  src: '../fonts/bricolage-grotesque-latin-wght.woff2',
  weight: '200 800',
  style: 'normal',
  variable: '--ff-bricolage',
  display: 'swap',
});
const publicSans = localFont({
  src: '../fonts/public-sans-latin-wght.woff2',
  weight: '100 900',
  style: 'normal',
  variable: '--ff-public-sans',
  display: 'swap',
});
const jetbrains = localFont({
  src: '../fonts/jetbrains-mono-latin-wght.woff2',
  weight: '100 800',
  style: 'normal',
  variable: '--ff-jetbrains',
  display: 'swap',
});
const fraunces = localFont({
  src: '../fonts/fraunces-latin-wght.woff2',
  weight: '100 900',
  style: 'normal',
  variable: '--ff-fraunces',
  display: 'swap',
  preload: false,
  adjustFontFallback: 'Times New Roman',
});
const sourceSans = localFont({
  src: '../fonts/source-sans-3-latin-wght.woff2',
  weight: '200 900',
  style: 'normal',
  variable: '--ff-source-sans',
  display: 'swap',
  preload: false,
});
// One variable file serves both weights, as it did before the move to self-hosting (400 and 600 faces).
const plexSans = localFont({
  src: [
    { path: '../fonts/ibm-plex-sans-latin-wght.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/ibm-plex-sans-latin-wght.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--ff-plex-sans',
  display: 'swap',
  preload: false,
});
const plexMono = localFont({
  src: [
    { path: '../fonts/ibm-plex-mono-latin-400.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/ibm-plex-mono-latin-600.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--ff-plex-mono',
  display: 'swap',
  preload: false,
});
const instrumentSerif = localFont({
  src: '../fonts/instrument-serif-latin-400.woff2',
  weight: '400',
  style: 'normal',
  variable: '--ff-instrument-serif',
  display: 'swap',
  preload: false,
  adjustFontFallback: 'Times New Roman',
});
const figtree = localFont({
  src: '../fonts/figtree-latin-wght.woff2',
  weight: '300 900',
  style: 'normal',
  variable: '--ff-figtree',
  display: 'swap',
  preload: false,
});

export const fontVariables = [
  bricolage, publicSans, jetbrains, fraunces, sourceSans, plexSans, plexMono, instrumentSerif, figtree,
]
  .map((f) => f.variable)
  .join(' ');
