// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const CSS_PATH = path.join(process.cwd(), 'src/app/experience/experience.css');
const CSS = fs.readFileSync(CSS_PATH, 'utf8');

function extractRuleBlock(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, 'm').exec(css);
  return match ? match[1] : '';
}

function extractAtRuleBlock(css: string, atRuleRegex: RegExp): string | null {
  const match = atRuleRegex.exec(css);
  if (!match) return null;
  const openBraceIndex = css.indexOf('{', match.index);
  if (openBraceIndex === -1) return null;

  let depth = 0;
  for (let i = openBraceIndex; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}') {
      depth--;
      if (depth === 0) {
        return css.slice(openBraceIndex + 1, i);
      }
    }
  }
  return null;
}

function findEnclosingHeaders(css: string, index: number): string[] {
  const headers: string[] = [];
  const stack: { header: string; start: number }[] = [];
  let tokenStart = 0;

  for (let i = 0; i < index; i++) {
    const ch = css[i];
    if (ch === '{') {
      const header = css.slice(tokenStart, i).trim();
      stack.push({ header, start: i });
      tokenStart = i + 1;
    } else if (ch === '}') {
      stack.pop();
      tokenStart = i + 1;
    } else if (ch === ';') {
      tokenStart = i + 1;
    }
  }

  for (const item of stack) {
    headers.push(item.header);
  }
  return headers;
}

describe('experience.css contract', () => {
  it('keeps the native disclosure marker on .v2-xp-more summary (does not use display: inline-flex or none)', () => {
    const summaryBlock = extractRuleBlock(CSS, '.v2-xp-more summary');
    expect(summaryBlock).not.toBe('');
    expect(summaryBlock).toMatch(/display\s*:\s*list-item\b/i);
    expect(summaryBlock).not.toMatch(/display\s*:\s*(inline-flex|none)\b/i);
    expect(summaryBlock).toMatch(/overflow-wrap\s*:\s*anywhere\b/i);

    const bodyBlock = extractRuleBlock(CSS, '.v2-xp-more-body');
    expect(bodyBlock).toMatch(/overflow-wrap\s*:\s*anywhere\b/i);

    const langBlock = extractRuleBlock(CSS, '.v2-xp-languages');
    expect(langBlock).toMatch(/overflow-wrap\s*:\s*anywhere\b/i);
    expect(langBlock).not.toMatch(/max-width\s*:/i);
  });

  it('uses tokens only: no raw colour literals (#hex, rgb(, hsl(, oklch() or !important', () => {
    expect(CSS).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(CSS).not.toMatch(/\b(rgb|rgba|hsl|hsla|oklch)\s*\(/i);
    expect(CSS).not.toMatch(/!important/i);
  });

  it('guards every Story Mode animation and animation-timeline of .v2-xp-item or .v2-xp::before with @supports (animation-timeline: and prefers-reduced-motion: no-preference', () => {
    const ruleRegex = /(?:^|\n|\})\s*([^{}]*(?:\.v2-xp-item|\.v2-xp::before)[^{}]*)\{([^}]*)\}/g;
    let match: RegExpExecArray | null;
    let foundScrollAnim = false;

    while ((match = ruleRegex.exec(CSS)) !== null) {
      const body = match[2];
      const hasAnimTimeline = /animation-timeline\s*:/i.test(body);
      const hasNonNoneAnim = /animation\s*:(?!\s*none\b)/i.test(body);

      if (hasAnimTimeline || hasNonNoneAnim) {
        foundScrollAnim = true;
        const headers = findEnclosingHeaders(CSS, match.index).join(' ');
        expect(headers, `Rule "${match[1].trim()}" must be inside @media screen ...`).toMatch(/@media\s+screen\b/i);
        expect(headers, `Rule "${match[1].trim()}" must be inside @supports (animation-timeline: ...)`).toMatch(
          /@supports\s*\(\s*animation-timeline\s*:/i,
        );
        expect(headers, `Rule "${match[1].trim()}" must be inside prefers-reduced-motion: no-preference`).toMatch(
          /prefers-reduced-motion\s*:\s*no-preference/i,
        );
        if (match[1].includes('.v2-xp-item') && hasNonNoneAnim) {
          const animMatch = /animation\s*:\s*([^;]+)/i.exec(body);
          expect(animMatch?.[1] ?? '').toMatch(/\blinear\b/i);
        }
      }
    }

    expect(foundScrollAnim).toBe(true);
  });

  it('disables Story Mode animations in @media print', () => {
    const printBody = extractAtRuleBlock(CSS, /@media\s+print\s*\{/m);
    expect(printBody).not.toBeNull();
    expect(printBody).toContain('.v2-xp::before');
    expect(printBody).toContain('.v2-xp-item');
    expect(printBody).toMatch(/animation\s*:\s*none\b/i);
    expect(printBody).toMatch(/opacity\s*:\s*1\b/i);
    expect(printBody).toMatch(/transform\s*:\s*none\b/i);
  });
});
