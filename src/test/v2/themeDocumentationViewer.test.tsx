import { render } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import React from 'react';
import { ThemeDocumentationViewer } from '@/components/ThemeDocumentationViewer';
import { exportDesignSystemToMarkdown } from '@/lib/designSystemMd';
import { DEFAULT_FINTECH_MIDNIGHT } from '@/context/ThemeContext';

describe('ThemeDocumentationViewer hides machine-readable comments (PR A review #1)', () => {
  it('never displays bsz:typography or HTML comment markers when rendering design.md', () => {
    const md = exportDesignSystemToMarkdown({
      ...DEFAULT_FINTECH_MIDNIGHT,
      typography: { pairing: 'editorial', ratio: 1.333, tracking: -0.03 },
    });
    expect(md).toContain('<!-- bsz:typography');

    const { container } = render(
      <ThemeDocumentationViewer markdownText={md} themeName="Signal Paper" />,
    );

    expect(container.textContent).not.toContain('bsz:typography');
    expect(container.textContent).not.toContain('<!--');
    expect(container.textContent).not.toContain('-->');
  });
});
