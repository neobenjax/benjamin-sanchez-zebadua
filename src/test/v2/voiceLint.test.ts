// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { BANNED_WORDS, lintVoice } from '@/lib/voiceLint';

/** Words listed under "Banned words (copy lint)" in docs/design/voice-and-tone.md. */
function bannedWordsFromDoc(): string[] {
  const doc = fs.readFileSync(path.join(process.cwd(), 'docs/design/voice-and-tone.md'), 'utf8');
  const section = /## Banned words \(copy lint\)\s+([\s\S]*?)\n## /.exec(doc)?.[1] ?? '';
  return section
    .replace(/\.\s*$/m, '')
    .split(',')
    .map((w) => w.replace(/\(.*?\)/g, '').trim().toLowerCase())
    .filter(Boolean);
}

describe('voice lint (SIDE 56, FR-004)', () => {
  it('uses exactly the banned words listed in docs/design/voice-and-tone.md', () => {
    const fromDoc = bannedWordsFromDoc();
    expect(fromDoc.length).toBeGreaterThan(20);
    expect([...BANNED_WORDS].map((w) => w.toLowerCase()).sort()).toEqual([...fromDoc].sort());
  });

  it('finds nothing in plain copy', () => {
    expect(lintVoice('I find the real problem first. Then I build it.')).toEqual([]);
    expect(lintVoice('')).toEqual([]);
  });

  it('flags an em dash', () => {
    expect(lintVoice('I build things \u2014 and ship them.')).toEqual(['em dash']);
  });

  it.each([...BANNED_WORDS])('flags the banned word or phrase "%s" in any letter case', (word) => {
    expect(lintVoice(`I think this is ${word} work.`)).toContain(`banned: ${word}`);
    expect(lintVoice(`I think this is ${word.toUpperCase()} work.`)).toContain(`banned: ${word}`);
  });

  it('matches whole words only', () => {
    expect(lintVoice('The tapestries on the wall')).toEqual([]);
    expect(lintVoice('A discoursed topic')).toEqual([]);
  });

  it('flags "Product Manager" because the role is Product Owner', () => {
    expect(lintVoice('I worked as a Product Manager.')).toEqual(['Product Manager']);
    expect(lintVoice('I worked as a Product Owner.')).toEqual([]);
    expect(lintVoice('I worked as a product manager.')).toEqual(['Product Manager']);
    expect(lintVoice('I worked as a Product\nManager.')).toEqual(['Product Manager']);
  });
});
