import { describe, it, expect } from 'vitest';
import { scanNoPlainEmail } from '../../scripts/check-no-plain-email.mjs';

describe('no plain contact email guard', () => {
  it('finds zero occurrences of protected contact emails in git-tracked files', () => {
    const violations = scanNoPlainEmail({ build: false });
    expect(violations).toEqual([]);
  });
});
