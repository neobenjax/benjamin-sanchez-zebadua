import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { CV_DOWNLOAD_NAME, CV_ROUTE } from '@/lib/cv';

const mockInitBotId = vi.fn();

vi.mock('botid/client/core', () => ({
  initBotId: (...args: unknown[]) => mockInitBotId(...args),
}));

import CvDownloadButton from '@/components/CvDownloadButton';

describe('CvDownloadButton', () => {
  const originalFetch = globalThis.fetch;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    vi.clearAllMocks();
    mockInitBotId.mockReturnValue(undefined);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  });

  it('renders server markup with no href, no ".pdf", and no "/api/cv" text', () => {
    const html = renderToStaticMarkup(
      <CvDownloadButton className="v2-cta">Download CV</CvDownloadButton>
    );
    expect(html).not.toContain('href=');
    expect(html.toLowerCase()).not.toContain('.pdf');
    expect(html).not.toContain('/api/cv');
  });

  it('has role button, accessible name equal to children, is keyboard focusable, and passes extra props', () => {
    render(
      <CvDownloadButton className="v2-cta" data-testid="cv-btn">
        Download CV
      </CvDownloadButton>
    );
    const btn = screen.getByRole('button', { name: 'Download CV' });
    expect(btn).toHaveAttribute('type', 'button');
    expect(btn).toHaveAttribute('data-testid', 'cv-btn');
    btn.focus();
    expect(btn).toHaveFocus();
  });

  it('click triggers POST /api/cv and downloads through a temporary anchor', async () => {
    const user = userEvent.setup();
    const blob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
    const mockFetch = vi.fn().mockResolvedValueOnce(
      new Response(blob, {
        status: 200,
        headers: { 'Content-Type': 'application/pdf' },
      })
    );
    globalThis.fetch = mockFetch as unknown as typeof fetch;

    const createObjectURL = vi.fn().mockReturnValue('blob:http://localhost/cv-blob');
    const revokeObjectURL = vi.fn();
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;

    const anchorClickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const appendSpy = vi.spyOn(document.body, 'appendChild');

    render(<CvDownloadButton>Download CV</CvDownloadButton>);
    await user.click(screen.getByRole('button', { name: 'Download CV' }));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(CV_ROUTE, { method: 'POST' });
    });

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
    const appendedAnchor = appendSpy.mock.calls
      .map((call) => call[0])
      .find((node): node is HTMLAnchorElement => node instanceof HTMLAnchorElement);
    expect(appendedAnchor).toBeDefined();
    expect(appendedAnchor?.getAttribute('download')).toBe(CV_DOWNLOAD_NAME);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:http://localhost/cv-blob');

    anchorClickSpy.mockRestore();
    appendSpy.mockRestore();
  });

  it('shows a role="alert" message when the download response fails', async () => {
    const user = userEvent.setup();
    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 })
    ) as unknown as typeof fetch;

    render(<CvDownloadButton>Download CV</CvDownloadButton>);
    await user.click(screen.getByRole('button', { name: 'Download CV' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('The CV download did not work. Please try again.');
  });
});
