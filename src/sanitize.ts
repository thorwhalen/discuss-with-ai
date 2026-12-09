// SPDX-License-Identifier: MIT
/**
 * Text hygiene for prompts: invisible-character stripping (with the joiner rule), title
 * cleaning, and delimiting page text in tags whose closing tag it cannot forge.
 */

// Controls except tab and newline, soft hyphen, fillers, bidi controls, zero-width space,
// word joiners and invisible operators, BOM, interlinear marks, Tags block, variation selectors
// (the plain range FE00-FE0D; FE0E and FE0F are handled separately).
const INVISIBLE =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F­͏؜ᅟᅠ឴឵᠋-᠏​‎‏‪-‮⁠-⁯ㅤ︀-︍﻿ﾠ￹-￻\u{1D173}-\u{1D17A}\u{E0000}-\u{E0FFF}]/gu;
// A joiner survives only between two visible non-ASCII characters (emoji sequences, Persian, Indic).
const LONE_JOINER = /(?<![^\u0000-\u007F‌‍])[‌‍]|[‌‍](?![^\u0000-\u007F‌‍])/gu;
const VARIATION_RUN = /([︎️])[︎️]+/gu;

const once = (t: string) =>
  t.replace(/\r\n?/g, '\n').replace(INVISIBLE, '').replace(LONE_JOINER, '').replace(VARIATION_RUN, '$1');

/**
 * Removes control, bidirectional, filler, tag and other invisible characters; keeps a
 * zero-width joiner or non-joiner between two visible non-ASCII characters. Idempotent.
 * // seam candidate: a sanitizer for hosts that must keep every joiner.
 */
export function stripInvisible(text: string): string {
  for (let prev = ''; prev !== text; ) {
    prev = text;
    text = once(text);
  }
  return text;
}

/** The first `max` code points of `text`, and whether anything was cut. */
export function cutChars(text: string, max: number): [string, boolean] {
  const chars = [...text];
  return chars.length > max ? [chars.slice(0, max).join(''), true] : [text, false];
}

/** A title for a prompt: invisible characters gone, whitespace runs one space, `"` as `'`, cut with `…`. */
export function cleanTitle(title: string, max: number): string {
  const t = stripInvisible(title).replace(/\s+/g, ' ').replace(/"/g, "'").trim();
  const [cut, cutOff] = cutChars(t, max);
  return cutOff ? cut + '…' : cut || 'untitled';
}

/** `<tag>`, newline, `body`, newline, `</tag>`, with any `<document` or `<selection` tag inside `body` defused. */
export function tagBlock(tag: 'document' | 'selection', body: string): string {
  const safe = stripInvisible(body).replace(/<(?=\/?(?:document|selection))/gi, '&lt;');
  return `<${tag}>\n${safe}\n</${tag}>`;
}
