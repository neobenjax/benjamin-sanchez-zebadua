import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import ContactMailLink from '@/components/ContactMailLink';
import { buildMailtoHref, decodeContactEmail } from '@/lib/contactEmail';

describe('ContactMailLink', () => {
  it('renders href without an address in server markup and decodes after mount', async () => {
    const ssrHtml = renderToStaticMarkup(
      <ContactMailLink>Email me</ContactMailLink>,
    );
    expect(ssrHtml).toContain('href="mailto:"');
    expect(ssrHtml).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);

    render(<ContactMailLink>Email me</ContactMailLink>);
    const link = screen.getByRole('link', { name: 'Email me' });
    await waitFor(() =>
      expect(link).toHaveAttribute('href', buildMailtoHref(decodeContactEmail('primary'))),
    );
  });

  it('preserves query parameters in both SSR and hydrated hrefs', async () => {
    const query = 'subject=Hello&body=World';
    const ssrHtml = renderToStaticMarkup(
      <ContactMailLink kind="legacy" query={query}>
        Reach Out
      </ContactMailLink>,
    );
    expect(ssrHtml).toContain(`href="mailto:?${query.replace(/&/g, '&amp;')}"`);

    render(
      <ContactMailLink kind="legacy" query={query}>
        Reach Out
      </ContactMailLink>,
    );
    const link = screen.getByRole('link', { name: 'Reach Out' });
    await waitFor(() =>
      expect(link).toHaveAttribute(
        'href',
        buildMailtoHref(decodeContactEmail('legacy'), query),
      ),
    );
  });

  it('is keyboard focusable and forwards className and aria attributes', async () => {
    const user = userEvent.setup();
    render(
      <ContactMailLink className="v2-cta" aria-describedby="email-hint">
        Email
      </ContactMailLink>,
    );

    const link = screen.getByRole('link', { name: 'Email' });
    expect(link).toHaveClass('v2-cta');
    expect(link).toHaveAttribute('aria-describedby', 'email-hint');

    await user.tab();
    expect(link).toHaveFocus();
  });
});
