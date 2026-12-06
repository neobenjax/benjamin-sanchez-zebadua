import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';
import CommunityEngagement from '@/components/CommunityEngagement';
import type { PostInfo } from '@/lib/posts';

describe('CommunityEngagement links (SIDE 53)', () => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
  );

  it('links each story to /articles/<slug>, not the old /entry/<slug>', () => {
    const stories = [
      {
        slug: 'cn-cycle-2025',
        title: 'General Support: CN Cycle for CHEO 2025',
        date: '2025-05-04T00:00:00',
        description: 'Fixture description.',
        category: 'Community Impact',
        contentType: 'articles',
      },
    ] as unknown as PostInfo[];
    const { container } = render(<CommunityEngagement stories={stories} />);
    const hrefs = [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/articles/cn-cycle-2025');
    expect(hrefs.some((h) => h?.startsWith('/entry/'))).toBe(false);
  });
});
