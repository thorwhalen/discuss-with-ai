// SPDX-License-Identifier: MIT
/**
 * Building what a delivery carries: prefill links (`encodeURIComponent`, never `+`), shell
 * commands (POSIX single quotes), the scheme denylist and the length limits.
 */
import { DiscussError } from './errors';
import type { Limits, TargetRecord } from './types';

/** An option to put in a link or command: the parameter's name on the target and its value. */
export type SentOption = readonly [name: string, value: string];

const DENIED = /^(javascript|data|vbscript|blob|file|about):$/i;

/** `'text'` in POSIX single quotes (`'` becomes `'\''`); a text starting with `-` gets a space first so it is never a flag. */
export function shellQuote(text: string): string {
  const t = text.startsWith('-') ? ' ' + text : text;
  return `'${t.replace(/'/g, "'\\''")}'`;
}

/** Throws `unsafe-url` unless `url` parses and its scheme is not on the denylist. */
export function assertSafeUrl(url: string): void {
  let protocol = '';
  try {
    protocol = new URL(url).protocol;
  } catch {
    /* falls through to the throw */
  }
  if (!protocol || DENIED.test(protocol)) throw new DiscussError('unsafe-url', `Unsafe or invalid URL: ${url}`, { url });
}

/** The link for a `prefill-url` template: prompt and options encoded, scheme checked. */
export function buildUrl(template: string, prompt: string, options: readonly SentOption[]): string {
  let url = template.replace('{prompt}', () => encodeURIComponent(prompt));
  for (const [name, value] of options) {
    url += (url.includes('?') ? '&' : '?') + name + '=' + encodeURIComponent(value);
  }
  assertSafeUrl(url);
  return url;
}

/** The command for a `copy-command` template: `{flags}` as ` --name 'value'` each, `{prompt}` quoted. */
export function buildCommand(template: string, prompt: string, options: readonly SentOption[]): string {
  const flags = options.map(([n, v]) => ` --${n} ${shellQuote(v)}`).join('');
  return template.replace(/\{(flags|prompt)\}/g, (_m, k: string) => (k === 'flags' ? flags : shellQuote(prompt)));
}

/** True when a link is too long for its target: too many prompt characters, or (http and https only) too long a URL. */
export function overLimit(target: TargetRecord, url: string, prompt: string, limits: Limits): boolean {
  if (target.maxPromptChars !== undefined && [...prompt].length > target.maxPromptChars) return true;
  return /^https?:/i.test(url) && url.length > (target.maxUrlLength ?? limits.maxUrlLength);
}
