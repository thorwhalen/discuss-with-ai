/**
 * The one-command test: the script-tag example, driven like a reader would, in Chromium and WebKit.
 * Requests to claude.ai are fulfilled locally, so no real AI site is ever contacted.
 */
import { expect, test, type BrowserContext, type Locator, type Page } from '@playwright/test';

const PAGE = '/examples/01-script-tag.html';

/** Fulfil claude.ai locally and record every URL asked for. */
async function fakeClaude(context: BrowserContext): Promise<string[]> {
  const asked: string[] = [];
  await context.route(/^https:\/\/claude\.ai\//, (route) => {
    asked.push(route.request().url());
    return route.fulfill({ status: 200, contentType: 'text/html', body: '<title>fake claude</title>' });
  });
  return asked;
}

/**
 * Press a link and return the URL it sends to. The anchor's own href is the plan the click carries.
 * Chromium also reports the new tab, which must have requested that very URL; Playwright's WebKit
 * does not surface a `noopener` tab at all, so there the href is all that can be observed.
 */
async function openedBy(page: Page, link: Locator, asked: string[]): Promise<URL> {
  const href = await link.getAttribute('href');
  expect(await link.getAttribute('target')).toBe('_blank');
  expect(await link.getAttribute('rel')).toContain('noopener');
  if (page.context().browser()?.browserType().name() === 'chromium') {
    const before = asked.length;
    const [tab] = await Promise.all([page.context().waitForEvent('page'), link.click()]);
    await tab.waitForLoadState('domcontentloaded').catch(() => undefined);
    expect(new URL(tab.url()).href).toBe(href);
    expect(asked.length).toBeGreaterThan(before);
    await page.bringToFront();
  } else {
    await link.click();
  }
  return new URL(href!);
}

const promptOf = (u: URL) => u.searchParams.get('q') ?? '';

test('script tag, panel, fixed and custom buttons', async ({ page, context, baseURL }) => {
  const asked = await fakeClaude(context);
  const pageUrl = `${baseURL}${PAGE}`;
  await page.goto(pageUrl);

  // The fixed button: a new claude.ai tab with the default prompt about this very page.
  await page.getByRole('button', { name: 'Discuss with AI' }).click();
  const fixed = await openedBy(page, page.getByRole('link', { name: 'With Claude AI' }), asked);
  expect(`${fixed.origin}${fixed.pathname}`).toBe('https://claude.ai/new');
  expect(promptOf(fixed)).toMatch(/^Read http:\/\/127\.0\.0\.1:4173\/examples\/01-script-tag\.html\. Then reply /);

  // A custom button, created from the panel.
  await page.bringToFront();
  const trigger = page.getByRole('button', { name: 'Discuss with AI' });
  if ((await trigger.getAttribute('aria-expanded')) !== 'true') await trigger.click();
  await page.getByRole('button', { name: 'New button' }).click();
  await page.getByLabel('Button name').fill('Summarize');
  await page.locator('textarea:not([readonly])').fill('{source} Summarize it in three bullets.');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Summarize', { exact: true }).first()).toBeVisible();

  // It survives a reload (localStorage) and sends a prompt that starts with the page address.
  await page.reload();
  await page.getByRole('button', { name: 'Discuss with AI' }).click();
  const custom = await openedBy(page, page.getByRole('link', { name: 'Summarize', exact: true }), asked);
  expect(promptOf(custom).startsWith(pageUrl)).toBe(true);
  expect(promptOf(custom)).toContain('Summarize');
});

test('copy button writes the prompt to the clipboard', async ({ page, context, browserName, baseURL }) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions are Chromium-only');
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: baseURL });
  await fakeClaude(context);
  await page.goto(PAGE);
  // Turn the element into a row with only the copy target, then press its button.
  await page.evaluate(() => {
    const el = document.querySelector('discuss-with-ai')!;
    el.setAttribute('variant', 'row');
    el.setAttribute('targets', 'copy');
  });
  await page.getByRole('button', { name: /Copy prompt/ }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^Read http:\/\/127\.0\.0\.1:4173\/examples\/01-script-tag\.html\./);
});
