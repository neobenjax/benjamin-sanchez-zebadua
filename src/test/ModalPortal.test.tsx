import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { ModalPortal } from '@/components/ui/ModalPortal';

describe('ModalPortal', () => {
  it('renders its children into document.body, outside the parent container', () => {
    const { container } = render(
      <div data-testid="parent">
        <ModalPortal>
          <div role="dialog" aria-label="demo" />
        </ModalPortal>
      </div>
    );
    const dialog = screen.getByRole('dialog', { name: 'demo' });
    expect(dialog.parentElement).toBe(document.body);
    expect(container.contains(dialog)).toBe(false);
  });

  it('removes the children from the body when unmounted', () => {
    const { unmount } = render(
      <ModalPortal>
        <div role="dialog" aria-label="demo" />
      </ModalPortal>
    );
    expect(screen.queryByRole('dialog')).not.toBeNull();
    unmount();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('renders nothing on the server', () => {
    const html = renderToString(
      <ModalPortal>
        <div>secret</div>
      </ModalPortal>
    );
    expect(html).toBe('');
  });
});
