/**
 * Voice and copy lint (SIDE 56, FR-004).
 * Enforces the plain-voice rules and banned words from docs/design/voice-and-tone.md.
 */

export const BANNED_WORDS: readonly string[] = [
  'delve',
  'testament',
  'tapestry',
  'pivotal',
  'crucial',
  'furthermore',
  'subsequently',
  'seamless',
  'seamlessly',
  'foster',
  'synergy',
  'multifaceted',
  'spearheaded',
  'leveraged',
  'orchestrated',
  'passionate about',
  'robust',
  'game-changer',
  'paramount',
  'imperative',
  'inundated',
  'ubiquitous',
  'esoteric',
  'discourse',
  'paradigm',
  'interplay',
  'vibrant',
  'underscores',
  'highlights',
  'allow me to',
  'it is worth noting that',
  'elevate',
  'reimagined',
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const BANNED_WORD_PATTERNS: ReadonlyArray<{ word: string; pattern: RegExp }> = BANNED_WORDS.map(
  (word) => {
    const escaped = escapeRegExp(word).replace(/\s+/g, '\\s+');
    return {
      word,
      pattern: new RegExp(`\\b${escaped}\\b`, 'i'),
    };
  },
);

const PRODUCT_MANAGER_PATTERN = /\bProduct\s+Manager\b/i;

export function lintVoice(text: string): string[] {
  const findings: string[] = [];

  if (text.includes('\u2014')) {
    findings.push('em dash');
  }

  for (const { word, pattern } of BANNED_WORD_PATTERNS) {
    if (pattern.test(text)) {
      findings.push(`banned: ${word}`);
    }
  }

  if (PRODUCT_MANAGER_PATTERN.test(text)) {
    findings.push('Product Manager');
  }

  return findings;
}
