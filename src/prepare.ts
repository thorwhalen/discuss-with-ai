// SPDX-License-Identifier: MIT
/**
 * `prepare`: turns the page and a button into a plan (final prompt, delivery, options,
 * what leaves the page, warnings). Reads the page, writes nothing, performs no effect.
 *
 * The body is written once as `prepareMaybe`, which returns a plan or a promise of one and
 * stays synchronous when nothing in it is asynchronous (the click rule: see `discuss`).
 */
import { builtinsOf, storedButtons } from './buttons';
import { DEFAULT_PROMPT, limitsOf, messagesOf } from './defaults';
import { browserEnv } from './deliver';
import { DiscussError } from './errors';
import { buildCommand, buildUrl, overLimit, type SentOption } from './link';
import { cleanTitle, cutChars, stripInvisible, tagBlock } from './sanitize';
import { currentPage, isLocalAddress, mainText } from './source';
import { CORE_TARGETS, findTarget } from './targets-core';
import { renderTemplate, renderWith, templateVars } from './template';
import type {
  Delivery,
  DiscussionButton,
  DiscussionPlan,
  DiscussOptions,
  DiscussRequest,
  Messages,
  PageDatum,
  PageEnv,
  PlanOption,
  PlanWarning,
  Target,
  WarningCode,
} from './types';

type Maybe<T> = T | Promise<T>;
/** Applies `fn` to `value` directly when it is not a promise, so synchronous inputs stay synchronous. */
const andThen = <A, B>(value: Maybe<A>, fn: (a: A) => Maybe<B>): Maybe<B> =>
  value instanceof Promise ? value.then(fn) : fn(value);

const LINKED = ['prefill-url', 'copy-command'];
const KINDS = [...LINKED, 'copy-then-open', 'share', 'function'];
const fail = (code: ConstructorParameters<typeof DiscussError>[0], message: string, details?: unknown): never => {
  throw new DiscussError(code, message, details);
};

function checkTarget(t: Target): Target {
  if (t.arrival === 'auto-send') fail('auto-send-refused', `Target "${t.id}" sends at once.`, { id: t.id });
  const slots = (t.template ?? '').split('{prompt}').length - 1;
  if (!KINDS.includes(t.kind) || (t.kind === 'function' && !t.send) || (LINKED.includes(t.kind) && slots !== 1)) {
    fail('invalid-target', `Invalid target "${t.id}".`, { id: t.id });
  }
  return t;
}

function findButton(request: DiscussRequest, options: DiscussOptions): Maybe<DiscussionButton | null> {
  const b = request.button;
  if (b && typeof b === 'object') return b;
  const builtins = builtinsOf(options);
  if (b === undefined) return builtins[0] ?? null;
  const fixed = builtins.find((x) => x.id === b);
  return (
    fixed ??
    storedButtons(options).then((list) => list.find((x) => x.id === b) ?? fail('unknown-button', `No button "${b}".`, { id: b }))
  );
}

function findTargetFor(request: DiscussRequest, button: DiscussionButton | null, options: DiscussOptions): Target {
  const ref = request.target ?? button?.target;
  const t = typeof ref === 'object' ? ref : findTarget(ref ?? '', options.targets ?? CORE_TARGETS);
  return checkTarget(t ?? fail('unknown-target', `No target "${ref}".`, { id: ref }));
}

const given = (o: Record<string, string | undefined>) => Object.entries(o).filter((e): e is [string, string] => !!e[1]);

function planOptions(request: DiscussRequest, button: DiscussionButton | null, target: Target): PlanOption[] {
  const all = new Map(
    given({ model: request.model ?? button?.model, effort: request.effort ?? button?.effort, ...request.options }),
  );
  const params = target.params ?? {};
  const order = [...Object.keys(params), ...all.keys()].filter((n, i, a) => all.has(n) && a.indexOf(n) === i);
  return order.map((name) => {
    const honored = params[name]?.honored ?? 'no';
    const sent = LINKED.includes(target.kind) && (honored === 'yes' || honored === 'app-only') && !!params[name]?.name;
    return { name, value: all.get(name) as string, honored, sent };
  });
}

function chooseDelivery(
  target: Target,
  prompt: string,
  title: string,
  opts: PlanOption[],
  options: DiscussOptions,
  warn: (code: WarningCode, key: keyof Messages) => void,
): Delivery {
  const sent: SentOption[] = opts.filter((o) => o.sent).map((o) => [target.params?.[o.name]?.name as string, o.value]);
  const copy = (): Delivery => {
    opts.forEach((o) => (o.sent = false));
    return { kind: 'copy', text: prompt, what: 'prompt', ...(target.openUrl ? { thenOpen: target.openUrl } : {}) };
  };
  switch (target.kind) {
    case 'prefill-url': {
      if (target.status === 'broken') return copy();
      const url = buildUrl(target.template as string, prompt, sent);
      if (!overLimit(target, url, prompt, limitsOf(options))) return { kind: 'open', url };
      warn('overflow-fallback', 'warnOverflow');
      return copy();
    }
    case 'copy-command':
      return { kind: 'copy', text: buildCommand(target.template as string, prompt, sent), what: 'command' };
    case 'share':
      if ((options.env ?? browserEnv()).share) return { kind: 'share', data: { ...(title ? { title } : {}), text: prompt } };
      warn('share-unavailable', 'warnShareUnavailable');
      return copy();
    case 'function':
      return { kind: 'function' };
    default:
      return copy();
  }
}

/**
 * The synchronous-when-possible body of `prepare`: a plan, or a promise of one when the
 * button is stored, or the resolver or extractor is asynchronous.
 */
export function prepareMaybe(request: DiscussRequest = {}, options: DiscussOptions = {}): Maybe<DiscussionPlan> {
  const limits = limitsOf(options);
  const messages = messagesOf(options);
  const page = request.page ?? {};
  return andThen(findButton(request, options), (button) => {
    const target = findTargetFor(request, button, options);
    const document = page.document ?? globalThis.document;
    const url = page.url ?? globalThis.location?.href ?? fail('no-page', 'No page URL: pass page.url or run in a browser.');
    const env: PageEnv = { url, document, target, button };
    const lang = page.lang ?? document?.documentElement?.lang;
    const base = { url, source: url, title: page.title ?? document?.title ?? '', visibility: (isLocalAddress(url) ? 'private' : 'unknown') as 'private' | 'unknown', ...(lang ? { lang } : {}) };
    return andThen((options.source ?? currentPage)(env, base), (source) => {
      const content = request.content ?? 'link';
      const textMode = content === 'text';
      const raw = request.prompt ?? button?.prompt ?? DEFAULT_PROMPT;
      const fn = typeof raw === 'function' ? raw : undefined;
      const names = fn ? [] : templateVars(raw as string);
      const preamble = textMode && !fn && !names.includes('text') ? messages.textPreamble : '';
      const used = [...names, ...templateVars(preamble)];
      const needText = textMode || used.includes('text');
      const selection = (page.selection ?? document?.getSelection?.()?.toString() ?? '').trim();
      if (used.includes('selection') && !selection) fail('no-selection', 'Nothing is selected.');
      const warnings: PlanWarning[] = [];
      const label = target.label;
      const warn = (code: WarningCode, key: keyof Messages, vars: Record<string, string> = {}, param?: string) =>
        warnings.push({ code, message: renderTemplate(messages[key], { target: label, ...vars }), ...(param ? { param } : {}) });
      return andThen(needText ? (page.text ?? (options.extract ?? mainText)(env)) : '', (got) => {
        let text = got.trim();
        if (needText && !text) fail('no-text', 'The page has no text to send.');
        const [cut, cutOff] = cutChars(text, limits.maxTextChars);
        if (cutOff) {
          text = cut + '\n[…]';
          warn('text-truncated', 'warnTruncated', { max: String(limits.maxTextChars) });
        }
        const vars: Record<string, string> = {
          ...source.vars,
          source: textMode ? messages.sourcePhrase : source.source,
          url: source.url,
          title: cleanTitle(source.title, limits.maxTitleChars),
          lang: source.lang ?? '',
          ...(needText ? { text: tagBlock('document', text) } : {}),
          ...(selection ? { selection: tagBlock('selection', selection) } : {}),
        };
        const unknown: string[] = [];
        const rendered = fn
          ? fn({ source, target, content, vars })
          : renderWith(preamble + (raw as string), vars, (n) => unknown.includes(n) || unknown.push(n));
        const prompt = stripInvisible(rendered).trim();
        if (unknown.length) warn('unfilled-placeholder', 'warnPlaceholder', { names: unknown.map((n) => `{${n}}`).join(', ') });
        const leaves = (['url', 'title', 'text', 'selection'] as PageDatum[]).filter((n) =>
          fn
            ? !!vars[n] && prompt.includes(vars[n] as string)
            : used.includes(n) || (n === 'url' && !textMode && used.includes('source')),
        );
        const opts = planOptions(request, button, target);
        const delivery = chooseDelivery(target, prompt, vars.title === 'untitled' ? '' : (vars.title as string), opts, options, warn);
        if (target.kind !== 'function') {
          for (const o of opts) {
            if (o.honored !== 'app-only' && !o.sent) warn('param-not-sent', 'warnParamNotSent', { param: o.name, value: o.value }, o.name);
            if (o.honored === 'app-only') warn('param-app-only', 'warnParamAppOnly', { param: o.name }, o.name);
          }
        }
        if (source.visibility === 'private' && !source.reachableBy?.includes(target.id) && prompt.includes(source.url) && target.kind !== 'function') {
          warn('private-source', 'warnPrivate');
        }
        if (target.needsInstall) warn('needs-install', 'warnNeedsInstall');
        if (target.status === 'community') warn('unverified-target', 'warnUnverified');
        if (target.caveat || target.status === 'broken') {
          warnings.push({ code: 'target-caveat', message: target.caveat ?? messages.warnBroken });
        }
        return { button, target, source, content, prompt, delivery, options: opts, leaves, warnings };
      });
    });
  });
}

/** Builds the plan for a request. Rejects with a `DiscussError` (see its codes); runs no effect. */
export function prepare(request?: DiscussRequest, options?: DiscussOptions): Promise<DiscussionPlan> {
  return new Promise((resolve) => resolve(prepareMaybe(request, options)));
}
