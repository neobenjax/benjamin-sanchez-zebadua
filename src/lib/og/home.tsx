import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ImageResponse } from 'next/og';
import { ABOUT_PHOTO } from '@/data/about';
import { SITE } from '@/data/site';
import { SIGNAL_PAPER_TOKENS } from '@/lib/tokens';
import { OG_SIZE, getOgFonts } from './index';

interface HomeOgImages {
  portrait: string | null;
  heroArt: string | null;
}

let cachedHeroArtDataUri: string | null = null;
let cachedPortraitDataUri: string | null = null;

function publicFilePath(urlPath: string): string {
  const rel = urlPath.replace(/^\/+/, '');
  return path.join(process.cwd(), 'public', rel);
}

async function loadHomeOgImages(): Promise<HomeOgImages> {
  let portrait: string | null = null;
  let heroArt: string | null = null;

  try {
    if (cachedPortraitDataUri) {
      portrait = cachedPortraitDataUri;
    } else {
      const buf = fs.readFileSync(publicFilePath(ABOUT_PHOTO.src));
      cachedPortraitDataUri = `data:image/jpeg;base64,${buf.toString('base64')}`;
      portrait = cachedPortraitDataUri;
    }
  } catch {
    portrait = null;
  }

  try {
    if (cachedHeroArtDataUri) {
      heroArt = cachedHeroArtDataUri;
    } else {
      const webpBuf = fs.readFileSync(publicFilePath('/art/mood-code.webp'));
      const pngBuf = await sharp(webpBuf).png().toBuffer();
      cachedHeroArtDataUri = `data:image/png;base64,${pngBuf.toString('base64')}`;
      heroArt = cachedHeroArtDataUri;
    }
  } catch {
    heroArt = null;
  }

  return { portrait, heroArt };
}

/**
 * Reset the module-level image cache (used in unit tests to exercise fallback paths).
 */
export function resetHomeOgImageCache(): void {
  cachedHeroArtDataUri = null;
  cachedPortraitDataUri = null;
}

/**
 * Render the 1200x630 PNG home Open Graph card with Signal Paper tokens,
 * the live hero headline, the hero art plate, and Benjamin's portrait.
 * Falls back to a clean text-only card if image loading fails.
 */
export async function renderHomeOgImage(): Promise<Response> {
  const fonts = getOgFonts();
  const { portrait, heroArt } = await loadHomeOgImages();
  const [first, ...rest] = SITE.headline.split('. ');
  const line1 = rest.length > 0 ? `${first}.` : first;
  const line2 = rest.join('. ');
  const hasMedia = Boolean(heroArt || portrait);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '56px 64px',
          backgroundColor: SIGNAL_PAPER_TOKENS.primary_bg,
          color: SIGNAL_PAPER_TOKENS.text_primary,
          fontFamily: 'Public Sans',
          gap: 44,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            flex: 1,
            height: '100%',
          }}
        >
          <div
            style={{
              width: 72,
              height: 4,
              backgroundColor: SIGNAL_PAPER_TOKENS.accent,
              marginBottom: 22,
            }}
          />
          <div
            style={{
              fontFamily: 'JetBrains Mono',
              fontSize: 22,
              color: SIGNAL_PAPER_TOKENS.text_secondary,
              letterSpacing: '0.02em',
              marginBottom: 32,
            }}
          >
            benjaminsz.com
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              fontFamily: 'Bricolage Grotesque',
              fontWeight: 700,
              fontSize: hasMedia ? 54 : 64,
              lineHeight: 1.12,
              letterSpacing: '-0.025em',
              color: SIGNAL_PAPER_TOKENS.text_primary,
            }}
          >
            <span>{line1}</span>
            {line2 ? (
              <span
                style={{
                  color: SIGNAL_PAPER_TOKENS.accent,
                  marginTop: 8,
                }}
              >
                {line2}
              </span>
            ) : null}
          </div>
        </div>

        {hasMedia ? (
          <div
            style={{
              display: 'flex',
              position: 'relative',
              width: 472,
              height: 420,
              alignItems: 'flex-start',
              justifyContent: 'flex-end',
              paddingTop: 20,
            }}
          >
            {heroArt ? (
              <div
                style={{
                  display: 'flex',
                  padding: 14,
                  backgroundColor: SIGNAL_PAPER_TOKENS.surface_card,
                  border: `1px solid ${SIGNAL_PAPER_TOKENS.border_subtle}`,
                  borderRadius: 12,
                  boxShadow: '0 10px 28px rgba(17, 19, 24, 0.08)',
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={heroArt}
                  alt=""
                  width={412}
                  height={276}
                  style={{
                    width: 412,
                    height: 276,
                    objectFit: 'cover',
                    borderRadius: 6,
                  }}
                />
              </div>
            ) : null}

            {portrait ? (
              <div
                style={{
                  display: 'flex',
                  position: heroArt ? 'absolute' : 'relative',
                  bottom: heroArt ? 24 : 0,
                  left: heroArt ? 0 : 0,
                  width: 164,
                  height: 164,
                  borderRadius: 9999,
                  overflow: 'hidden',
                  border: `4px solid ${SIGNAL_PAPER_TOKENS.primary_bg}`,
                  boxShadow: '0 8px 20px rgba(17, 19, 24, 0.14)',
                  backgroundColor: SIGNAL_PAPER_TOKENS.surface_card,
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={portrait}
                  alt=""
                  width={156}
                  height={156}
                  style={{
                    width: 156,
                    height: 156,
                    objectFit: 'cover',
                    borderRadius: 9999,
                  }}
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        {
          name: 'Bricolage Grotesque',
          data: fonts.display,
          weight: 700,
          style: 'normal',
        },
        {
          name: 'Public Sans',
          data: fonts.body,
          weight: 400,
          style: 'normal',
        },
        {
          name: 'JetBrains Mono',
          data: fonts.mono,
          weight: 400,
          style: 'normal',
        },
      ],
    },
  );
}
