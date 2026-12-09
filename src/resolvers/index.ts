// SPDX-License-Identifier: MIT
/**
 * discuss-with-ai/resolvers: source resolvers (seam 1) that point the AI at a better address
 * than the page itself. Use them together as `chainResolvers(githubRaw, markdownAlternate)`.
 */
import type { PageSource, PageEnv, SourceResolver } from '../types.js';

const GITHUB_BLOB = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+)$/;

/** The `href` of the page's `<link rel=alternate type=text/markdown>`, resolved against `url`. */
function markdownHref(env: PageEnv): string | undefined {
  const link = env.document?.querySelector('link[rel~="alternate"][type="text/markdown"]');
  const href = link?.getAttribute('href');
  if (!href) return undefined;
  try {
    return new URL(href, env.url).href;
  } catch {
    return undefined;
  }
}

/**
 * When the page advertises a Markdown twin (`link[rel~=alternate][type="text/markdown"]`),
 * the source becomes that address (resolved against the page URL); otherwise `base` unchanged.
 */
export const markdownAlternate: SourceResolver = (env: PageEnv, base: PageSource): PageSource => {
  const href = markdownHref(env);
  return href ? { ...base, source: href } : base;
};

/**
 * When the URL is `https://github.com/{owner}/{repo}/blob/{ref}/{path}`, the source becomes the
 * matching `raw.githubusercontent.com` address; otherwise `base` unchanged. A query string or
 * fragment on the page URL is dropped.
 */
export const githubRaw: SourceResolver = (env: PageEnv, base: PageSource): PageSource => {
  const bare = env.url.split(/[?#]/)[0] ?? env.url;
  const m = GITHUB_BLOB.exec(bare);
  if (!m) return base;
  const [, owner, repo, ref, path] = m;
  return { ...base, source: `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${path}` };
};
