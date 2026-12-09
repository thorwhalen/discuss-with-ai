/**
 * The one-command test: the script-tag example, driven like a reader would, in Chromium and WebKit.
 *
 * SAFETY: nothing here may reach the operating system or a real AI site. Links are real anchors
 * (`target=_blank`), and a headless WebKit can hand a new window to the machine's default browser,
 * so the test never lets a link navigate: a capture-phase click listener installed before the page
 * loads records the anchor and calls preventDefault, `window.open` is replaced by a recorder, and
 * the test asserts on the recorded calls. Any request outside localhost is aborted, and any popup
 * fails the test.
 */
import { expect, test, type Page } from '@playwright/test';

const PAGE = '/examples/01-script-tag.html';

interface Recorded { kind: 'anchor' | 'open'; href: string; target: string | null; rel: string | null }

/** Install the guard before any page script runs, and fail on anything that escapes. */
async function guard(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const calls: Recorded[] = [];
    (window as unknown as { __dwaCalls: Recorded[] }).__dwaCalls = calls;
    document.addEventListener('click', (e) => {
      const a = e.composedPath().find((n) => n instanceof HTMLAnchorElement) as HTMLAnchorElement | undefined;
      if (!a) return;
      calls.push({ kind: 'anchor', href: a.href, target: a.getAttribute('target'), rel: a.getAttribute('rel') });
      e.preventDefault();
    }, true);
    window.open = (url?: string | URL) => {
      calls.push({ kind: 'open', href: String(url), target: null, rel: null });
      return null;
    };
  });
  await page.context().route((u) => u.hostname !== '127.0.0.1', (route) => route.abort());
  page.on('popup', () => { throw new Error('a popup escaped the guard'); });
}

const calls = (page: Page) => page.evaluate(() => (window as unknown as { __dwaCalls: Recorded[] }).__dwaCalls);
const promptOf = (href: string) => new URL(href).searchParams.get('q') ?? '';

test('script tag, panel, fixed and custom buttons', async ({ page, baseURL }) => {
  await guard(page);
  const pageUrl = `${baseURL}${PAGE}`;
  await page.goto(pageUrl);

  // The fixed button is a link to a new claude.ai chat with the default prompt about this very page.
  await page.getByRole('button', { name: 'Discuss with AI' }).click();
  await page.getByRole('link', { name: 'With Claude AI' }).click();
  const [fixed] = await calls(page);
  expect(fixed).toMatchObject({ kind: 'anchor', target: '_blank' });
  expect(fixed!.rel).toContain('noopener');
  expect(fixed!.href.startsWith('https://claude.ai/new?q=')).toBe(true);
  expect(promptOf(fixed!.href)).toMatch(/^Read http:\/\/127\.0\.0\.1:4173\/examples\/01-script-tag\.html\. Then reply /);

  // A custom button, created from the panel.
  const trigger = page.getByRole('button', { name: 'Discuss with AI' });
  if ((await trigger.getAttribute('aria-expanded')) !== 'true') await trigger.click();
  await page.getByRole('button', { name: 'Add a button…' }).click();
  await page.getByLabel('Button name').fill('Summarize');
  await page.locator('textarea:not([readonly])').fill('{source} Summarize it in three bullets.');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Summarize', { exact: true }).first()).toBeVisible();

  // It survives a reload (localStorage), and its link carries the typed prompt exactly once.
  await page.reload();
  await page.getByRole('button', { name: 'Discuss with AI' }).click();
  await page.getByRole('link', { name: 'Summarize', exact: true }).click();
  const [custom] = await calls(page);
  expect(promptOf(custom!.href)).toBe(`${pageUrl} Summarize it in three bullets.`);
});

test('copy button writes the prompt to the clipboard', async ({ page, context, browserName, baseURL }) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions are Chromium-only');
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: baseURL });
  await guard(page);
  await page.goto(PAGE);
  // Turn the element into a row with only the copy target, then press its button.
  await page.evaluate(() => {
    const el = document.querySelector('discuss-with-ai')!;
    el.setAttribute('variant', 'row');
    el.setAttribute('targets', 'copy');
  });
  await page.getByRole('button', { name: /Copy prompt/ }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^Read http:\/\/127\.0\.0\.1:4173\/examples\/01-script-tag\.html\./);
  expect(await calls(page)).toEqual([]);
});
