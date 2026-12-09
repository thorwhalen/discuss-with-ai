// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { chainResolvers, currentPage, isLocalAddress, mainText } from '../src/source';
import { CLAUDE } from '../src/targets-core';
import type { PageEnv, PageSource } from '../src/types';

const base: PageSource = { url: 'https://e.test/', source: 'https://e.test/', title: 'T', visibility: 'unknown' };
const env = (document?: Document): PageEnv => ({ url: base.url, document, target: CLAUDE, button: null });

describe('isLocalAddress', () => {
  it.each([
    'http://localhost:3000/a', 'http://app.localhost/', 'http://127.0.0.1:4173/x', 'http://127.1.2.3/', 'http://[::1]:8080/',
    'http://0.0.0.0/', 'http://10.1.2.3/', 'http://172.16.0.1/', 'http://172.31.255.255/', 'http://192.168.1.5/',
    'http://169.254.1.1/', 'http://printer.local/', 'file:///Users/x/a.html', 'http://[fd12::1]/', 'http://LOCALHOST./',
  ])('%s is local', (u) => expect(isLocalAddress(u)).toBe(true));
  it.each([
    'https://example.com/post', 'http://172.32.0.1/', 'http://172.15.0.1/', 'http://192.169.1.1/', 'http://11.0.0.1/',
    'https://localhost.example.com/', 'https://notlocal.com/', 'not a url', 'http://8.8.8.8/',
  ])('%s is not', (u) => expect(isLocalAddress(u)).toBe(false));
  it('currentPage marks a local page private, and leaves a stated visibility alone', () => {
    const local = { ...base, url: 'http://127.0.0.1:4173/p', source: 'http://127.0.0.1:4173/p' };
    expect(currentPage(env(), local)).toEqual({ ...local, visibility: 'private' });
    expect(currentPage(env(), { ...local, visibility: 'public' })).toMatchObject({ visibility: 'public' });
  });
});

describe('resolvers', () => {
  it('currentPage returns base unchanged', () => {
    expect(currentPage(env(), base)).toBe(base);
  });
  it('chainResolvers passes each result on, synchronously when all are', () => {
    const r = chainResolvers((_e, b) => ({ ...b, source: 'a' }), (_e, b) => ({ ...b, title: b.source + '!' }));
    expect(r(env(), base)).toEqual({ ...base, source: 'a', title: 'a!' });
  });
  it('an empty chain is the identity', () => {
    expect(chainResolvers()(env(), base)).toBe(base);
  });
  it('an async member makes the rest wait', async () => {
    const r = chainResolvers(async (_e, b) => ({ ...b, source: 'a' }), (_e, b) => ({ ...b, source: b.source + 'b' }));
    expect(await r(env(), base)).toMatchObject({ source: 'ab' });
  });
});

describe('mainText', () => {
  const doc = (html: string) => {
    document.body.innerHTML = html;
    return document;
  };
  it('prefers article, then main, [role=main], body', () => {
    expect(mainText(env(doc('<nav>n</nav><main>M</main><article>A</article>')))).toBe('A');
    expect(mainText(env(doc('<nav>n</nav><main>M</main>')))).toBe('M');
    expect(mainText(env(doc('<div role="main">R</div>')))).toBe('R');
    expect(mainText(env(doc('<p>B</p>')))).toBe('B');
  });
  it('collapses three or more newlines to two', () => {
    expect(mainText(env(doc('<article>a\n\n\n\nb</article>')))).toBe('a\n\nb');
  });
  it('is empty without a document', () => {
    expect(mainText(env())).toBe('');
  });
});
