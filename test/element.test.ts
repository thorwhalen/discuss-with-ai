// @vitest-environment happy-dom
/** The element: attributes to options, data-* mounting, anchors for open plans, events, names as text. */
import { beforeEach, describe, expect, it } from 'vitest';
import { autoInit } from '../src/auto';
import { defineElement, mount, type DiscussWithAIElement } from '../src/element';
import { CORE_TARGETS, listButtons } from '../src/index';
import { TARGETS } from '../src/targets';
import { fakeEnv } from './helpers';

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const root = (el: Element) => el.shadowRoot!;
const store = () => {
  const data: any[] = [];
  return {
    getList: async () => ({ data: [...data], total: data.length }),
    create: async (d: any) => (data.push(d), d),
    update: async (id: string, p: any) => Object.assign(data.find((x) => x.id === id), p),
    delete: async (id: string) => void data.splice(data.findIndex((x) => x.id === id), 1),
    status: () => ({ backend: 'test' }),
  };
};

beforeEach(() => {
  document.body.innerHTML = '';
  defineElement();
});

async function make(html: string, opts?: any) {
  document.body.innerHTML = html;
  const el = document.body.firstElementChild as DiscussWithAIElement;
  if (opts) el.options = opts;
  await tick();
  return el;
}

describe('element', () => {
  it('row variant: one real anchor per fixed button, href computed from the page', async () => {
    const el = await make('<discuss-with-ai variant="row" page-url="https://example.com/post" page-title="A post"></discuss-with-ai>', { store: store(), env: fakeEnv() });
    const links = [...root(el).querySelectorAll('a')];
    expect(links.map((a) => a.textContent)).toEqual(['With Claude AI', 'With Claude Code']);
    expect(links[0]!.getAttribute('href')).toMatch(/^https:\/\/claude\.ai\/new\?q=/);
    expect(decodeURIComponent(links[0]!.getAttribute('href')!)).toContain('https://example.com/post');
    expect(links[0]!.getAttribute('rel')).toBe('noopener noreferrer');
    expect(links[0]!.getAttribute('target')).toBe('_blank');
  });

  it('targets attribute selects the fixed buttons', async () => {
    const el = await make('<discuss-with-ai variant="row" targets="chatgpt" page-url="https://e.com/"></discuss-with-ai>', { store: store() });
    expect([...root(el).querySelectorAll('.b')].map((a) => a.textContent)).toEqual(['With ChatGPT']);
  });

  it('the targets attribute and headless listButtons agree on the fixed buttons', async () => {
    const ids = ['claude', 'chatgpt', 'gemini', 'grok'];
    const el = await make(`<discuss-with-ai variant="row" targets="${ids.join(',')}" page-url="https://e.com/"></discuss-with-ai>`, { store: store() });
    const shown = [...root(el).querySelectorAll('.b')].map((a) => a.textContent);
    const targets = ids.map((id) => TARGETS.find((t) => t.id === id)!);
    const headless = (await listButtons({ targets, store: store() })).map((e) => e.button.name);
    expect(shown).toEqual(headless);
    expect(shown).toEqual(['With Claude AI', 'With ChatGPT', 'With Gemini', 'With Grok']);
  });

  it('with nothing listed, the allowlist is the core targets and the fixed buttons are the two Claude ones', async () => {
    const el = await make('<discuss-with-ai variant="row" page-url="https://e.com/"></discuss-with-ai>', { store: store() });
    expect([...root(el).querySelectorAll('.b')].map((a) => a.textContent)).toEqual(['With Claude AI', 'With Claude Code']);
    expect((el as any)._targets().map((t: any) => t.id)).toEqual(CORE_TARGETS.map((t) => t.id));
  });

  it('custom=off shows no stored buttons and no editor', async () => {
    const s = store();
    await s.create({ id: 'x1', name: 'Mine', target: 'claude', prompt: 'p' });
    const el = await make('<discuss-with-ai variant="row" custom="off" page-url="https://e.com/"></discuss-with-ai>', { store: s });
    expect(root(el).textContent).not.toContain('Mine');
  });

  it('panel: the trigger has aria attributes, and the panel lists buttons with Adjust', async () => {
    const el = await make('<discuss-with-ai page-url="https://example.com/p"></discuss-with-ai>', { store: store(), env: fakeEnv() });
    const t = root(el).querySelector('button.t') as HTMLElement;
    expect(t.getAttribute('aria-haspopup')).toBe('dialog');
    expect(t.getAttribute('aria-expanded')).toBe('false');
    expect(t.textContent).toBe('Discuss with AI');
    el.show();
    await tick();
    expect(t.getAttribute('aria-expanded')).toBe('true');
    expect(root(el).querySelectorAll('.li').length).toBe(2);
    expect(root(el).textContent).toContain('Add a button…');
    el.hide();
    expect(t.getAttribute('aria-expanded')).toBe('false');
  });

  it('a custom button name with markup stays text', async () => {
    const s = store();
    await s.create({ id: 'x1', name: '<img src=x onerror=a()>', target: 'claude', prompt: 'p {source}' });
    const el = await make('<discuss-with-ai variant="row" page-url="https://e.com/"></discuss-with-ai>', { store: s });
    expect(root(el).querySelector('img')).toBeNull();
    expect(root(el).textContent).toContain('<img src=x onerror=a()>');
  });

  it('events: discuss-prepare is cancelable, discuss-result carries the result', async () => {
    const env = fakeEnv();
    const el = await make('<discuss-with-ai variant="row" targets="copy" page-url="https://e.com/"></discuss-with-ai>', { store: store(), env });
    const seen: string[] = [];
    el.addEventListener('discuss-prepare', (e) => { seen.push('prepare'); (e as CustomEvent).preventDefault(); });
    (root(el).querySelector('.b') as HTMLElement).click();
    await tick();
    expect(seen).toEqual(['prepare']);
    expect(env.calls).toEqual([]);
    const results: any[] = [];
    el.addEventListener('discuss-prepare', () => {}, { once: true });
    const el2 = await make('<discuss-with-ai variant="row" targets="copy" page-url="https://e.com/"></discuss-with-ai>', { store: store(), env });
    el2.addEventListener('discuss-result', (e) => results.push((e as CustomEvent).detail));
    (root(el2).querySelector('.b') as HTMLElement).click();
    await tick();
    expect(env.calls[0]).toMatch(/^copy /);
    expect(results[0].status).toBe('copied');
    expect(root(el2).querySelector('[role=status]')!.textContent).toContain('Copy prompt');
  });

  it('data-* mounting via autoInit', async () => {
    document.body.innerHTML = '<div data-discuss-with-ai data-variant="row" data-targets="claude" data-icon-only data-page-url="https://e.com/"></div>';
    const els = autoInit();
    expect(els.length).toBe(1);
    const el = els[0]!;
    expect(el.getAttribute('variant')).toBe('row');
    expect(el.getAttribute('targets')).toBe('claude');
    expect(el.hasAttribute('icon-only')).toBe(true);
    expect(autoInit().length).toBe(0);
  });

  it('mount() creates the element in a host', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const el = mount(host, { variant: 'row', store: store(), page: { url: 'https://e.com/' } });
    await tick();
    expect(el.parentElement).toBe(host);
    expect(root(el).querySelectorAll('.b').length).toBe(2);
  });

  it('keyboard: focus enters the panel and survives the link swap; Esc returns it to the trigger', async () => {
    const el = await make('<discuss-with-ai page-url="https://example.com/p"></discuss-with-ai>', { store: store(), env: fakeEnv() });
    const t = root(el).querySelector('button.t') as HTMLElement;
    t.focus();
    t.click();
    await tick(60);
    const active = root(el).activeElement as HTMLElement;
    expect(active).toBeTruthy();
    expect(active.closest('.li')).not.toBeNull();
    expect(active.tagName).toBe('A');
    active.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }));
    await tick();
    expect(root(el).activeElement).toBe(t);
    expect(t.getAttribute('aria-expanded')).toBe('false');
  });

  it('adjust: not-sent tag from the target, no amber duplicate, one line when neither is honored', async () => {
    const el = await make('<discuss-with-ai page-url="https://example.com/p"></discuss-with-ai>', { store: store(), env: fakeEnv() });
    el.show();
    await tick();
    (root(el).querySelector('.ad') as HTMLElement).click();
    await tick(60);
    const text = root(el).textContent!;
    expect(root(el).querySelector('h2')!.textContent).toBe('Adjust: With Claude AI');
    expect(text).toContain('Model and effort: choose them in');
    expect(root(el).querySelector('ul.nt:not([hidden])')).toBeNull();
    expect(text).toContain('the page address');
  });

  it('new button: the saved prompt is exactly what was typed, and its link carries it once', async () => {
    const st = store();
    const el = await make('<discuss-with-ai page-url="https://example.com/p" page-title="P"></discuss-with-ai>', { store: st, env: fakeEnv() });
    el.show();
    await tick();
    (root(el).querySelector('.nw') as HTMLElement).click();
    await tick(60);
    const name = root(el).querySelector('input:not([type=checkbox])') as HTMLInputElement;
    name.value = 'Summarize';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    const prompt = root(el).querySelector('textarea:not([readonly])') as HTMLTextAreaElement;
    prompt.value = '{source} Summarize it in three bullets.';
    prompt.dispatchEvent(new Event('input', { bubbles: true }));
    await tick(60);
    const save = [...root(el).querySelectorAll('button')].find((b) => b.textContent === 'Save') as HTMLElement;
    save.click();
    await tick(80);
    const { data } = await st.getList();
    expect(data).toHaveLength(1);
    expect(data[0].prompt).toBe('{source} Summarize it in three bullets.');
    const a = [...root(el).querySelectorAll('a')].find((x) => x.textContent === 'Summarize')!;
    expect(decodeURIComponent(a.getAttribute('href')!.split('q=')[1]!)).toBe('https://example.com/p Summarize it in three bullets.');
  });
});
