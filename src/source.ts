/**
 * The page as the core sees it: the identity resolver (`currentPage`), a way to chain
 * resolvers (synchronous when all are), and the default text extractor (`mainText`).
 */
import type { PageSource, SourceResolver, TextExtractor } from './types';

/** True when a cloud AI cannot open this address: localhost, loopback, private and link-local ranges, `.local` hosts, `file:` URLs. */
export function isLocalAddress(url: string): boolean {
  let u: URL;
  try { u = new URL(url); } catch { return false; }
  const h = u.hostname.toLowerCase().replace(/^\[|\]$|\.$/g, '');
  return (
    u.protocol === 'file:' ||
    /(^|\.)localhost$|\.local$|^(::1?|f[cd]..:.*|fe[89ab].:.*)$/.test(h) ||
    /^(127|10|0)\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\./.test(h) && /^[\d.]+$/.test(h)
  );
}

/** Seam 1 default: the page's own URL and title; an address a cloud AI cannot reach is marked private, so the plan warns. */
export const currentPage: SourceResolver = (_env, base) =>
  base.visibility === 'unknown' && isLocalAddress(base.url) ? { ...base, visibility: 'private' } : base;

const isPromise = (v: unknown): v is Promise<unknown> => !!v && typeof (v as Promise<unknown>).then === 'function';

/** Runs resolvers in order, each given the previous result; the chain is synchronous when every resolver is. */
export function chainResolvers(...resolvers: SourceResolver[]): SourceResolver {
  return (env, base) =>
    resolvers.reduce<PageSource | Promise<PageSource>>(
      (acc, r) => (isPromise(acc) ? acc.then((s) => r(env, s)) : r(env, acc)),
      base,
    );
}

/** Seam 2 default: rendered text of the first of `article`, `main`, `[role=main]`, `body`. */
export const mainText: TextExtractor = ({ document: doc }) => {
  const el = doc && ['article', 'main', '[role=main]', 'body'].map((s) => doc.querySelector<HTMLElement>(s)).find(Boolean);
  if (!el) return '';
  return (el.innerText ?? el.textContent ?? '').replace(/\n{3,}/g, '\n\n');
};
