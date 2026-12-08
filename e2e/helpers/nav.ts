import type { Page } from '@playwright/test';

/** Open the narrow-width disclosure menu when it is collapsed (SIDE-66). No-op at wide widths. */
export async function openNavIfCollapsed(page: Page): Promise<void> {
  const toggle = page.getByRole('button', { name: /^(open|close) menu$/i });
  if (await toggle.isVisible()) {
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
  }
}
