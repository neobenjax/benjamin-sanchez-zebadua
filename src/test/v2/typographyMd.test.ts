import { describe, it, expect } from 'vitest';
import { exportDesignSystemToMarkdown, importDesignSystemFromMarkdown } from '@/lib/designSystemMd';
import { DEFAULT_FINTECH_MIDNIGHT } from '@/context/ThemeContext';

describe('design.md carries typography (us-006-ac2)', () => {
  it('round-trips the typography choice', () => {
    const md = exportDesignSystemToMarkdown(
      { ...DEFAULT_FINTECH_MIDNIGHT, typography: { pairing: 'editorial', ratio: 1.333, tracking: -0.03 } },
      'Benjamin Sanchez Zebadua',
    );
    const back = importDesignSystemFromMarkdown(md);
    expect(back.typography).toEqual({ pairing: 'editorial', ratio: 1.333, tracking: -0.03 });
  });
});
