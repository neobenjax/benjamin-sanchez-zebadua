import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';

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

vi.mock('framer-motion', () => {
  const motionProps = new Set([
    'initial',
    'animate',
    'exit',
    'whileInView',
    'viewport',
    'transition',
    'variants',
  ]);
  const motionProxy = new Proxy(
    {},
    {
      get(_target, tag: string) {
        return React.forwardRef(function MockMotion(
          { children, ...rest }: Record<string, unknown> & { children?: React.ReactNode },
          ref: React.Ref<HTMLElement>
        ) {
          const domProps: Record<string, unknown> = {};
          for (const [key, value] of Object.entries(rest)) {
            if (!motionProps.has(key)) domProps[key] = value;
          }
          return React.createElement(tag, { ...domProps, ref }, children);
        });
      },
    }
  );
  return {
    motion: motionProxy,
    AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  };
});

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
      }
    );
  });

  it('renders without throwing and includes its main sections', () => {
    render(
      <ThemeProvider>
        <OldHome />
      </ThemeProvider>
    );

    expect(screen.getByRole('heading', { name: /benjamin sanchez zebadua/i })).toBeInTheDocument();
    expect(screen.getByText(/dual-core fintech discipline/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /the toolbox/i })).toBeInTheDocument();
  });
});
