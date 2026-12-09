// SPDX-License-Identifier: MIT
/**
 * `deliver` carries a plan out: open a link, copy, share, or call a function target.
 * It makes no decisions. The click rule: copy, open, share and `send` are all started before
 * the first `await`, so the browser still counts the user's click as an activation.
 */
import { messagesOf } from './defaults';
import { DiscussError } from './errors';
import { renderTemplate } from './template';
import type { BrowserEnv, DiscussOptions, DiscussPayload, DiscussResult, DiscussStatus, DiscussionPlan } from './types';

/** The real effects: `window.open`, the clipboard (with a textarea fallback), `navigator.share` when present. Reads globals only when called. */
export function browserEnv(): BrowserEnv {
  const nav = globalThis.navigator;
  const env: BrowserEnv = {
    open(url) {
      if (/^https?:/i.test(url)) {
        globalThis.open(url, '_blank', 'noopener,noreferrer');
        return;
      }
      const a = document.createElement('a');
      a.href = url;
      a.click();
    },
    async copy(text) {
      if (globalThis.isSecureContext && nav?.clipboard) return nav.clipboard.writeText(text);
      const area = document.createElement('textarea');
      area.value = text;
      area.style.cssText = 'position:fixed;opacity:0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      if (!ok) throw new Error('copy failed');
    },
  };
  if (nav?.share) env.share = (data) => nav.share(data);
  return env;
}

const attempt = (fn: () => unknown): Promise<unknown> => new Promise((resolve) => resolve(fn()));

/** Carries out `plan`. Resolves with a result (never rejects) except `not-deliverable` for a function target that lost its `send`. */
export async function deliver(
  plan: DiscussionPlan,
  options: Pick<DiscussOptions, 'env' | 'messages'> = {},
): Promise<DiscussResult> {
  const env = options.env ?? browserEnv();
  const m = messagesOf(options);
  const { delivery: d, target } = plan;
  const say = (key: keyof typeof m) => renderTemplate(m[key], { target: target.label });
  const result = (status: DiscussStatus, key: keyof typeof m, extra: Partial<DiscussResult> = {}): DiscussResult => ({
    status,
    plan,
    message: say(key),
    ...extra,
  });
  const failed = (error: unknown) => result('failed', 'failed', { error });
  if (d.kind === 'open') {
    try {
      env.open(d.url);
    } catch (error) {
      return failed(error);
    }
    return result('opened', 'opened');
  }
  if (d.kind === 'copy') {
    const written = attempt(() => env.copy(d.text));
    let opened = false;
    if (d.thenOpen) {
      try {
        env.open(d.thenOpen);
        opened = true;
      } catch {
        /* reported through the copy result below */
      }
    }
    try {
      await written;
    } catch (error) {
      return opened ? result('opened', 'copyFailed', { fallback: 'copy-failed', error }) : failed(error);
    }
    if (d.what === 'command') return result('copied', 'copiedCommand');
    return opened ? result('copied-and-opened', 'copiedAndOpened') : result('copied', 'copiedPrompt');
  }
  if (d.kind === 'share') {
    const shared = attempt(() => (env.share ? env.share(d.data) : Promise.reject(new Error('no share'))));
    try {
      await shared;
    } catch (error) {
      return (error as Error)?.name === 'AbortError' ? result('cancelled', 'cancelled') : failed(error);
    }
    return result('shared', 'shared');
  }
  if (!target.send) throw new DiscussError('not-deliverable', `Target "${target.id}" has no send function.`, { id: target.id });
  const payload: DiscussPayload = {
    prompt: plan.prompt,
    source: plan.source,
    options: Object.fromEntries(plan.options.map((o) => [o.name, o.value])),
    target,
    button: plan.button,
  };
  const sent = attempt(() => target.send?.(payload, env));
  try {
    await sent;
  } catch (error) {
    return failed(error);
  }
  return result('sent', 'sent');
}
