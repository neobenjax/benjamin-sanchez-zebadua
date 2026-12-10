import fs from 'node:fs';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { SITE } from '@/data/site';
import { SIGNAL_PAPER_TOKENS } from '@/lib/tokens';

export { renderHomeOgImage, resetHomeOgImageCache } from './home';

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = 'image/png' as const;

const MAX_TITLE_LENGTH = 110;

interface OgFontSet {
  display: ArrayBuffer;
  body: ArrayBuffer;
  mono: ArrayBuffer;
}

let cachedFonts: OgFontSet | null = null;

function readFontBuffer(filename: string): ArrayBuffer {
  const filePath = path.join(process.cwd(), 'src/fonts/og', filename);
  const buf = fs.readFileSync(filePath);
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

export function getOgFonts(): OgFontSet {
  if (!cachedFonts) {
    cachedFonts = {
      display: readFontBuffer('bricolage-grotesque-latin-700.ttf'),
      body: readFontBuffer('public-sans-latin-400.ttf'),
      mono: readFontBuffer('jetbrains-mono-latin-400.ttf'),
    };
  }
  return cachedFonts;
}

/** Truncate overly long titles safely so OG cards never overflow or throw. */
export function formatOgTitle(title: string): string {
  const normalized = title.trim().replace(/\s+/g, ' ');
  if (normalized.length <= MAX_TITLE_LENGTH) {
    return normalized;
  }
  const sliced = normalized.slice(0, MAX_TITLE_LENGTH - 3).trimEnd();
  return `${sliced}...`;
}

export interface RenderOgImageOptions {
  title: string;
  kicker: string;
  subline?: string;
}

/**
 * Render a 1200x630 PNG Open Graph card using Signal Paper design tokens
 * and the self-hosted Signal font pairing.
 */
export async function renderOgImage({
  title,
  kicker,
  subline,
}: RenderOgImageOptions): Promise<Response> {
  const fonts = getOgFonts();
  const displayTitle = formatOgTitle(title);
  const titleSize = displayTitle.length > 55 ? 52 : 64;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          backgroundColor: SIGNAL_PAPER_TOKENS.primary_bg,
          color: SIGNAL_PAPER_TOKENS.text_primary,
          fontFamily: 'Public Sans',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              width: 72,
              height: 4,
              backgroundColor: SIGNAL_PAPER_TOKENS.accent,
              marginBottom: 24,
            }}
          />
          <div
            style={{
              fontFamily: 'JetBrains Mono',
              fontSize: 22,
              color: SIGNAL_PAPER_TOKENS.text_secondary,
              letterSpacing: '0.02em',
            }}
          >
            {kicker}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              fontFamily: 'Bricolage Grotesque',
              fontWeight: 700,
              fontSize: titleSize,
              lineHeight: 1.12,
              letterSpacing: '-0.025em',
              color: SIGNAL_PAPER_TOKENS.text_primary,
            }}
          >
            {displayTitle}
          </div>
          {subline ? (
            <div
              style={{
                fontFamily: 'Public Sans',
                fontSize: 30,
                color: SIGNAL_PAPER_TOKENS.text_secondary,
                marginTop: 20,
              }}
            >
              {subline}
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: `1px solid ${SIGNAL_PAPER_TOKENS.border_subtle}`,
            paddingTop: 24,
          }}
        >
          <div
            style={{
              fontFamily: 'Public Sans',
              fontSize: 22,
              color: SIGNAL_PAPER_TOKENS.text_primary,
            }}
          >
            {SITE.name}
          </div>
          <div
            style={{
              fontFamily: 'JetBrains Mono',
              fontSize: 20,
              color: SIGNAL_PAPER_TOKENS.text_secondary,
            }}
          >
            benjaminsz.com
          </div>
        </div>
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
