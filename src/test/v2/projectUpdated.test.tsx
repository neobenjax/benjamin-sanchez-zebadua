import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import React from 'react';
import * as projectContent from '@/lib/projectContent';
import ProjectIndex from '@/components/v2/ProjectIndex';
import ProjectPage from '@/app/projects/[slug]/page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Project last updated display', () => {
  it('ProjectIndex renders Updated <date> when committedAt exists and omits it when absent', () => {
    const spy = vi.spyOn(projectContent, 'getProjectUpdated').mockImplementation((slug) =>
      slug === 'companion' ? '2026-12-02T14:30:00.000Z' : null,
    );

    render(<ProjectIndex />);
    expect(spy).toHaveBeenCalled();

    const companionRow = screen.getByTestId('project-companion');
    const timeEl = companionRow.querySelector('time');
    expect(timeEl).not.toBeNull();
    expect(timeEl).toHaveAttribute('dateTime', '2026-12-02T14:30:00.000Z');
    expect(within(companionRow).getByText('Dec 2, 2026')).toBeInTheDocument();
    expect(companionRow.querySelector('.v2-project-meta')?.textContent).toContain('Updated Dec 2, 2026');

    const nudgenodeRow = screen.getByTestId('project-nudgenode');
    expect(nudgenodeRow.querySelector('time')).toBeNull();
    expect(nudgenodeRow.textContent).not.toContain('Updated ');
  });

  it('ProjectPage renders Updated <date> when committedAt exists and omits it when absent', async () => {
    const spy = vi.spyOn(projectContent, 'getProjectUpdated').mockReturnValue('2026-12-02T14:30:00.000Z');
    const uiWithDate = await ProjectPage({ params: Promise.resolve({ slug: 'companion' }) });
    const { container: c1, unmount } = render(uiWithDate);
    expect(spy).toHaveBeenCalledWith('companion');
    const meta1 = c1.querySelector('.v2-project-detail-meta');
    expect(meta1?.textContent).toContain('Updated Dec 2, 2026');
    const timeEl = meta1?.querySelector('time');
    expect(timeEl).toHaveAttribute('dateTime', '2026-12-02T14:30:00.000Z');
    unmount();

    spy.mockReturnValue(null);
    const uiWithoutDate = await ProjectPage({ params: Promise.resolve({ slug: 'companion' }) });
    const { container: c2 } = render(uiWithoutDate);
    const meta2 = c2.querySelector('.v2-project-detail-meta');
    expect(meta2?.querySelector('time')).toBeNull();
    expect(meta2?.textContent).not.toContain('Updated ');
  });
});
