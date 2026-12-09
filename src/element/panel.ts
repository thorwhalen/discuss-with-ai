/** The Adjust view: one form over one draft, recomputing the plan as fields change. */
import { h } from './dom';
import type { Labels } from './types';
import type { ContentMode, DiscussionPlan, Limits, TargetRecord } from '../types';

export interface Draft {
  /** The stored id for a custom button, else null. */
  id: string | null;
  name: string;
  target: string;
  prompt: string;
  model: string;
  effort: string;
  content: ContentMode;
  /** True while the "Save as button" name field is shown (a new button, or a built-in being saved). */
  saving: boolean;
}

export interface AdjustCtx {
  L: Labels;
  limits: Limits;
  draft: Draft;
  targets: readonly TargetRecord[];
  onChange(): void;
  onSend(): void;
  onSave(): void;
  onDelete(): void;
  onBack(): void;
  onSaveAs(): void;
}

/** Build the form; `update(plan, error)` refreshes everything that depends on the plan. */
export function adjustView(c: AdjustCtx) {
  const { L, draft: d, limits } = c;
  const custom = d.id !== null;
  const named = custom || d.saving;
  const bind = (k: 'name' | 'prompt' | 'model' | 'effort') => (e: Event) => {
    d[k] = (e.target as HTMLInputElement).value;
    count.textContent = `${d.prompt.length}/${limits.maxPromptLength}`;
    c.onChange();
  };
  const field = (text: string, ctl: HTMLElement, extra?: HTMLElement) =>
    h('label', { part: 'field' }, h('span', {}, text, extra ?? ''), ctl);

  const sel = h('select', { 'aria-label': L.target, onchange: (e: Event) => { d.target = (e.target as HTMLSelectElement).value; c.onChange(); } },
    ...c.targets.map((t) => h('option', { value: t.id, text: t.label })));
  sel.value = d.target;
  const count = h('span', { class: 'ct', text: `${d.prompt.length}/${limits.maxPromptLength}` });
  const prompt = h('textarea', { part: 'prompt', rows: 5, maxlength: limits.maxPromptLength, value: d.prompt, oninput: bind('prompt') });
  const nameCount = h('span', { class: 'ct', text: `${d.name.length}/${limits.maxNameLength}` });
  const name = h('input', { maxlength: limits.maxNameLength, value: d.name, autocomplete: 'off', oninput: (e: Event) => {
    d.name = (e.target as HTMLInputElement).value; nameCount.textContent = `${d.name.length}/${limits.maxNameLength}`; } });
  const dl = (id: string) => h('datalist', { id });
  const mDl = dl('dwa-m'), eDl = dl('dwa-e');
  const mTag = h('span', { class: 'tag' }), eTag = h('span', { class: 'tag' });
  const model = h('input', { list: 'dwa-m', value: d.model, autocomplete: 'off', oninput: bind('model') });
  const effort = h('input', { list: 'dwa-e', value: d.effort, autocomplete: 'off', oninput: bind('effort') });
  const text = h('input', { type: 'checkbox', checked: d.content === 'text', onchange: (e: Event) => {
    d.content = (e.target as HTMLInputElement).checked ? 'text' : 'link'; c.onChange(); } });
  const leaves = h('p', { class: 'ln' });
  const notes = h('ul', { class: 'nt w', part: 'notice', hidden: true });
  const err = h('p', { class: 'nt e', role: 'alert', hidden: true });
  const preview = h('textarea', { part: 'prompt', readonly: true, rows: 4, 'aria-label': L.preview });
  const send = h('button', { type: 'button', class: 'p', text: L.send, onclick: c.onSend });
  const actions = h('div', { class: 'ac' }, send);
  if (named) actions.append(h('button', { type: 'button', class: 'b', text: L.save, onclick: c.onSave }));
  else actions.append(h('button', { type: 'button', class: 'b', text: L.saveAsButton, onclick: c.onSaveAs }));
  if (custom) actions.append(h('button', { type: 'button', class: 'b dl', text: L.delete, onclick: c.onDelete }));
  actions.append(h('button', { type: 'button', class: 'b', text: L.cancel, onclick: c.onBack }));

  const el = h('div', { class: 'fm', part: 'adjust' },
    named ? field(L.buttonName, name, nameCount) : '',
    field(L.target, sel),
    field(L.prompt, prompt, count),
    field(L.model, model, mTag), mDl,
    field(L.effort, effort, eTag), eDl,
    h('label', { class: 'sw' }, text, L.sendText),
    leaves, notes, err,
    field(L.preview, preview),
    actions);

  const tag = (span: HTMLElement, plan: DiscussionPlan | null, key: string, value: string) => {
    const o = plan?.options.find((x) => x.name === key);
    span.className = 'tag' + (o?.sent ? ' s' : '');
    span.textContent = !value || !o ? '' : !o.sent ? L.notSentTag : o.honoured === 'app-only' ? L.appOnlyTag : L.sentTag;
  };
  const suggest = (list: HTMLElement, t: TargetRecord | undefined, key: string) =>
    list.replaceChildren(...(t?.params?.[key]?.values ?? []).map((v) => h('option', { value: v })));

  return {
    el,
    update(plan: DiscussionPlan | null, error?: string) {
      const t = c.targets.find((x) => x.id === d.target);
      suggest(mDl, t, 'model'); suggest(eDl, t, 'effort');
      tag(mTag, plan, 'model', d.model); tag(eTag, plan, 'effort', d.effort);
      leaves.textContent = plan ? `${L.leaves}: ${plan.leaves.join(', ') || '-'}` : '';
      notes.replaceChildren(...(plan?.warnings ?? []).map((w) => h('li', { text: w.message })));
      notes.hidden = !plan?.warnings.length;
      err.textContent = error ?? ''; err.hidden = !error;
      const dv = plan?.delivery;
      preview.value = !plan ? '' : dv?.kind === 'copy' ? dv.text : plan.prompt;
    },
    error(message: string) { err.textContent = message; err.hidden = false; },
  };
}
