// SPDX-License-Identifier: MIT
/**
 * discuss-with-ai/auto: defines the element and mounts one in every `[data-discuss-with-ai]`
 * element, reading its other `data-*` attributes (`data-variant`, `data-targets`, ...).
 * Side effect on import; add `data-manual` to the script tag to skip the automatic mount.
 */
import { defineElement, type DiscussWithAIElement } from './element';

const SKIP = new Set(['discuss-with-ai', 'dwa-mounted', 'manual']);

/** Mount an element in every `[data-discuss-with-ai]` under `root`. Returns the new elements. */
export function autoInit(root: ParentNode = document): DiscussWithAIElement[] {
  defineElement();
  const out: DiscussWithAIElement[] = [];
  root.querySelectorAll<HTMLElement>('[data-discuss-with-ai]').forEach((host) => {
    if (host.dataset.dwaMounted !== undefined || host.localName === 'discuss-with-ai') return;
    host.dataset.dwaMounted = '';
    const el = document.createElement('discuss-with-ai') as DiscussWithAIElement;
    for (const a of Array.from(host.attributes)) {
      const k = a.name.startsWith('data-') ? a.name.slice(5) : '';
      if (k && !SKIP.has(k)) el.setAttribute(k, a.value);
    }
    host.append(el);
    out.push(el);
  });
  return out;
}

if (typeof document !== 'undefined') {
  const manual = (document.currentScript as HTMLScriptElement | null)?.hasAttribute('data-manual');
  defineElement();
  if (!manual) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => autoInit(), { once: true });
    else autoInit();
  }
}
