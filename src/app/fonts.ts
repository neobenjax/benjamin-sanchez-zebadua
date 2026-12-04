/**
 * Self-hosted font families for the vetted pairings (FR-008, src/lib/tokens.ts).
 * next/font downloads them at build time and serves them from this origin, so
 * there is no runtime font CDN (deterministic for pixel-perfect-gate).
 * Only the default "signal" pairing is preloaded.
 */
import {
  Bricolage_Grotesque,
  Public_Sans,
  JetBrains_Mono,
  Fraunces,
  Source_Sans_3,
  IBM_Plex_Sans,
  IBM_Plex_Mono,
  Instrument_Serif,
  Figtree,
} from 'next/font/google';

const bricolage = Bricolage_Grotesque({ subsets: ['latin'], variable: '--ff-bricolage', display: 'swap' });
const publicSans = Public_Sans({ subsets: ['latin'], variable: '--ff-public-sans', display: 'swap' });
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--ff-jetbrains', display: 'swap' });
const fraunces = Fraunces({ subsets: ['latin'], variable: '--ff-fraunces', display: 'swap', preload: false });
const sourceSans = Source_Sans_3({ subsets: ['latin'], variable: '--ff-source-sans', display: 'swap', preload: false });
const plexSans = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '600'], variable: '--ff-plex-sans', display: 'swap', preload: false });
const plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '600'], variable: '--ff-plex-mono', display: 'swap', preload: false });
const instrumentSerif = Instrument_Serif({ subsets: ['latin'], weight: '400', variable: '--ff-instrument-serif', display: 'swap', preload: false });
const figtree = Figtree({ subsets: ['latin'], variable: '--ff-figtree', display: 'swap', preload: false });

export const fontVariables = [
  bricolage, publicSans, jetbrains, fraunces, sourceSans, plexSans, plexMono, instrumentSerif, figtree,
]
  .map((f) => f.variable)
  .join(' ');
