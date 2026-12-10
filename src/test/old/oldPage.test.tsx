import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { render, screen } from '@testing-library/react';
import type React from 'react';

vi.mock('next/navigation', () => ({
  usePathname: () => '/old',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

vi.mock('next/image', () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img {...props} alt={props.alt ?? ''} />
  ),
}));

import OldHome from '@/app/old/page';
import { ThemeProvider } from '@/context/ThemeContext';

describe('/old page', () => {
  beforeAll(() => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
        takeRecords() {
          return [];
        }
      }
    );
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  it('renders without throwing and includes its main sections', () => {
    render(
      <ThemeProvider>
        <OldHome />
      </ThemeProvider>
    );

    expect(screen.getByRole('heading', { level: 1, name: /benjamin sanchez zebadua/i })).toBeInTheDocument();
    expect(screen.getByText(/dual-core fintech discipline/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /the synergy/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /journey timeline/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /purpose-driven community engagement/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /strategic feed/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /the toolbox/i })).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();

    expect(screen.getAllByRole('link', { name: /read story/i }).length).toBeGreaterThan(0);
  });
});
