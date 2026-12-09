// SPDX-License-Identifier: MIT
/**
 * The `<discuss-with-ai>` custom element: a trigger, a popover panel, a row of buttons, or one
 * button, over the headless core. Shadow DOM, no framework. Looks: DESIGN.md at the repo root.
 */
import {
  BUILTIN_BUTTONS, CORE_TARGETS, DEFAULT_LIMITS, MESSAGES, browserEnv, buttonsForTargets, createDiscussWithAI, findTarget,
} from '../index';
import { defaultStore } from '../store';
import { TARGETS } from '../targets';
import { iconSvg } from '../icon';

const CLOSE_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
import type {
  BrowserEnv, ButtonEntry, ButtonStore, DiscussResult, DiscussWithAI, DiscussionButton, DiscussionPlan, Target,
} from '../types';
import { fill, h } from './dom';
import { LABELS } from './labels';
import { adjustView, type Draft } from './panel';
import { CSS } from './styles';
import type { ElementOptions, ElementVariant, Labels } from './types';

const Base = (typeof HTMLElement === 'undefined' ? class {} : HTMLElement) as typeof HTMLElement;
const ATTRS = ['variant', 'targets', 'buttons', 'custom', 'label', 'icon-only', 'no-trigger', 'content', 'prompt',
  'storage-key', 'page-url', 'page-title', 'scheme'] as const;
const UNDO_MS = 6000;
const TAG = 'discuss-with-ai';
const csv = (s: string | null) => (s ? s.split(',').map((x) => x.trim()).filter(Boolean) : undefined);
const msgOf = (e: unknown) => (e instanceof Error ? e.message : String(e));
const popoverOk = () => typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;

export class DiscussWithAIElement extends Base {
  static readonly observedAttributes: readonly string[] = ATTRS;
  private _o: ElementOptions = {};
  private _api: DiscussWithAI | null = null;
  private _entries: ButtonEntry[] = [];
  private _err = '';
  private _plans = new Map<string, DiscussionPlan>();
  private _errs = new Map<string, unknown>();
  private _paints = new Map<string, Set<() => void>>();
  private _sel = '';
  private _view: 'list' | 'adjust' = 'list';
  private _draft: Draft | null = null;
  private _dplan: DiscussionPlan | null = null;
  private _av: ReturnType<typeof adjustView> | null = null;
  private _tok = 0;
  private _notice: { text: string; undo?: () => void } | null = null;
  private _timer: ReturnType<typeof setTimeout> | undefined;
  private _pending = false;
  private _anchor: Element | undefined;
  private _fbOpen = false;
  private _trigger: HTMLElement | null = null;
  private _pop: HTMLElement | null = null;
  private _area: HTMLElement | null = null;
  private _live: HTMLElement | null = null;
  private _last: DiscussionPlan | null = null;
  private _ret = false;
  private _title = '';
  private _inerted: Element[] = [];

  get options(): ElementOptions { return this._o; }
  set options(v: ElementOptions) { this._o = v || {}; this._dirty(); }

  connectedCallback() {
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.addEventListener('pointerdown', this._grab, true);
    this._dirty();
  }
  disconnectedCallback() {
    this.removeEventListener('pointerdown', this._grab, true);
    this._unlisten();
  }
  attributeChangedCallback() { if (this.isConnected) this._dirty(); }

  show(anchor?: Element) {
    if (!this._pop) return;
    this._anchor = anchor;
    if (this._pop.popover !== undefined && !this._pop.classList.contains('fb')) {
      try { (this._pop as any).showPopover(); } catch { /* already open */ }
    } else this._fb(true);
  }
  hide() {
    if (!this._pop) return;
    if (this._pop.classList.contains('fb')) this._fb(false);
    else try { (this._pop as any).hidePopover(); } catch { /* already closed */ }
  }
  async refresh() {
    const api = this._ensure();
    try { this._entries = await api.listButtons(); this._err = ''; }
    catch (e) {
      this._err = msgOf(e);
      this._entries = this._builtins().map((button) => ({ button, builtin: true, available: true }));
    }
    this._paintArea();
    if (this._isOpen()) this._paintPanel();
  }

  // ---- configuration ------------------------------------------------------------------

  private _cfg() {
    const o = this._o, a = (n: string) => this.getAttribute(n), has = (n: string) => this.hasAttribute(n);
    const on = (n: string, d: boolean | undefined) => (a(n) === null ? d : a(n) !== 'off' && a(n) !== 'false');
    const page = { ...o.page, ...(a('page-url') ? { url: a('page-url')! } : {}), ...(a('page-title') ? { title: a('page-title')! } : {}) };
    return {
      variant: ((a('variant') as ElementVariant) || o.variant || 'panel') as ElementVariant,
      targetIds: csv(a('targets')) ?? o.targetIds,
      buttonIds: csv(a('buttons')) ?? o.buttonIds,
      custom: on('custom', o.custom) !== false,
      label: a('label') ?? o.label ?? '',
      iconOnly: has('icon-only') || !!o.iconOnly,
      noTrigger: has('no-trigger') || !!o.noTrigger,
      content: (a('content') as 'link' | 'text') || o.content || 'link',
      prompt: a('prompt') ?? o.prompt,
      key: a('storage-key') ?? o.storageKey,
      scheme: a('scheme') ?? o.scheme,
      page,
    };
  }
  private get L(): Labels { return { ...LABELS, ...this._o.labels }; }
  private get msgs() { return { ...MESSAGES, ...this._o.messages }; }
  /** The allowlist: the listed ids resolved against `options.targets` (else every shipped target), else `options.targets`, else the core's. */
  private _targets(): readonly Target[] {
    const { targetIds } = this._cfg(), o = this._o;
    if (!targetIds) return o.targets ?? CORE_TARGETS;
    return targetIds.map((id) => findTarget(id, o.targets ?? TARGETS)).filter(Boolean) as Target[];
  }
  /** One fixed button per allowed target; with nothing listed, the core's two (Claude AI, Claude Code). */
  private _builtins(): DiscussionButton[] {
    const c = this._cfg(), o = this._o;
    if (o.builtinButtons) return [...o.builtinButtons];
    const ts = c.targetIds || o.targets ? this._targets() : BUILTIN_BUTTONS.map((b) => findTarget(b.target, CORE_TARGETS) as Target);
    return buttonsForTargets(ts, c.prompt ? { prompt: c.prompt } : undefined);
  }
  private _ensure(): DiscussWithAI {
    if (this._api) return this._api;
    const c = this._cfg(), o = this._o;
    const empty: ButtonStore = {
      getList: async () => ({ data: [], total: 0 }),
      create: () => Promise.reject(new Error('off')), update: () => Promise.reject(new Error('off')),
      delete: () => Promise.reject(new Error('off')), status: () => ({ backend: 'off' }),
    };
    const store = !c.custom ? empty : o.store ?? defaultStore(c.key);
    return (this._api = createDiscussWithAI({
      source: o.source, extract: o.extract, env: o.env, limits: o.limits, messages: o.messages,
      targets: this._targets(), store, builtinButtons: this._builtins(),
    }));
  }
  private get _limits() { return { ...DEFAULT_LIMITS, ...this._o.limits }; }
  private get _env(): BrowserEnv { return this._o.env ?? browserEnv(); }

  private _dirty() {
    if (this._pending) return;
    this._pending = true;
    queueMicrotask(() => { this._pending = false; if (this.isConnected) { this._api = null; this._build(); void this.refresh(); } });
  }

  // ---- shell --------------------------------------------------------------------------

  private _build() {
    const root = this.shadowRoot!, c = this._cfg(), L = this.L;
    this._unlisten();
    this.setAttribute('data-dwa-v', c.variant);
    c.scheme ? this.setAttribute('data-dwa-s', c.scheme) : this.removeAttribute('data-dwa-s');
    const style = h('style', {});
    style.textContent = CSS;
    root.replaceChildren(style);
    this._trigger = this._pop = this._area = null;
    this._live = h('div', { class: 'rs', role: 'status', hidden: true });
    if (c.variant === 'panel') {
      const fb = !popoverOk();
      if (!c.noTrigger) {
        this._trigger = h('button', {
          type: 'button', class: 't' + (c.iconOnly ? ' i' : ''), part: 'trigger', 'aria-haspopup': 'dialog',
          'aria-expanded': 'false', 'aria-controls': 'pop', popovertarget: fb ? null : 'pop',
          'aria-label': c.iconOnly ? c.label || L.discuss : null, title: c.iconOnly ? c.label || L.discuss : null,
          onclick: fb ? () => this._fb(!this._fbOpen) : null,
        }, this._icon(), c.iconOnly ? null : h('span', { text: c.label || L.discuss }));
        root.append(this._trigger);
      }
      this._pop = h('div', { id: 'pop', class: 'pop' + (fb ? ' fb' : ''), part: 'panel', role: 'dialog', 'aria-label': L.panelTitle,
        popover: fb ? null : 'auto', onkeydown: (e: KeyboardEvent) => { if (e.key === 'Escape') { this._ret = true; if (fb) this._fb(false); } } });
      if (!fb) this._pop.addEventListener('toggle', (e) => (e as any).newState === 'open' ? this._opened() : this._closed());
      root.append(this._pop);
    } else {
      const row = c.variant === 'row';
      this._area = h('div', { class: row ? 'row' : '', role: row ? 'group' : null, 'aria-label': row ? c.label || L.discuss : null });
      root.append(this._area, this._live);
    }
  }
  private _icon() {
    const s = h('span', { class: 'ic', 'aria-hidden': 'true' });
    s.innerHTML = iconSvg({ size: 18 });
    return s;
  }
  private _isOpen() { return !!this._pop && (this._pop.classList.contains('fb') ? this._fbOpen : this._pop.matches(':popover-open')); }
  private _fb(open: boolean) {
    this._fbOpen = open;
    this._pop!.classList.toggle('open', open);
    if (open) { this._opened(); document.addEventListener('pointerdown', this._outside, true); }
    else { document.removeEventListener('pointerdown', this._outside, true); this._ret = true; this._closed(); }
  }
  private _outside = (e: Event) => { if (!e.composedPath().includes(this)) this._fb(false); };
  private _grab = () => { this._sel = (globalThis.getSelection?.()?.toString() ?? '').trim(); };
  private _onSize = () => this._place();
  private _unlisten() {
    document.removeEventListener('pointerdown', this._outside, true);
    removeEventListener('resize', this._onSize); removeEventListener('scroll', this._onSize, true);
  }

  private _opened() {
    this._trigger?.setAttribute('aria-expanded', 'true');
    this._view = 'list'; this._notice = null; this._clearLive();
    this._paintPanel(); this._place(); this._inert(true);
    addEventListener('resize', this._onSize); addEventListener('scroll', this._onSize, true);
    this._focusFirst();
  }
  private _closed() {
    this._trigger?.setAttribute('aria-expanded', 'false');
    removeEventListener('resize', this._onSize); removeEventListener('scroll', this._onSize, true);
    clearTimeout(this._timer);
    this._inert(false);
    if (this._ret) this._trigger?.focus();
    this._ret = false;
  }
  /** Below 640px the sheet is modal-like: the rest of the page is inert while it is open. */
  private _inert(on: boolean) {
    for (const e of this._inerted) e.removeAttribute('inert');
    this._inerted = [];
    if (!on || !matchMedia('(max-width:639px)').matches) return;
    for (let n: Element | null = this; n && n !== document.documentElement; n = n.parentElement)
      for (const sib of Array.from(n.parentElement?.children ?? []))
        if (sib !== n && !sib.hasAttribute('inert') && !['SCRIPT', 'STYLE'].includes(sib.tagName)) { sib.setAttribute('inert', ''); this._inerted.push(sib); }
  }
  private _focusFirst() {
    const p = this._pop!;
    ((p.querySelector('.li .b') ?? p.querySelector('h2')) as HTMLElement | null)?.focus();
  }
  private _place() {
    const p = this._pop;
    if (!p || !this._isOpen() || p.classList.contains('fb')) return;
    if (matchMedia('(max-width:639px)').matches) { p.style.left = p.style.top = ''; return; }
    const a = (this._anchor ?? this._trigger ?? this).getBoundingClientRect();
    const w = p.offsetWidth, ph = p.offsetHeight, vw = innerWidth, vh = innerHeight;
    p.style.left = `${Math.max(8, Math.min(a.left, vw - w - 8))}px`;
    p.style.top = `${a.bottom + 6 + ph <= vh ? a.bottom + 6 : Math.max(8, a.top - 6 - ph)}px`;
  }

  // ---- buttons ------------------------------------------------------------------------

  private _visible(): ButtonEntry[] {
    let es = this._entries.filter((e) => e.available);
    const ids = this._cfg().buttonIds;
    if (ids) es = ids.map((id) => es.find((e) => e.button.id === id)).filter(Boolean) as ButtonEntry[];
    return es;
  }
  private _req(b: DiscussionButton | string, content = this._cfg().content) {
    const page = { ...this._cfg().page, ...(this._sel ? { selection: this._sel } : {}) };
    return { button: b, content, page };
  }
  private _emit<K extends string>(name: K, detail: unknown, cancelable = false) {
    return this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true, cancelable }));
  }
  private _fail(e: unknown) { this._emit('discuss-error', { error: e }); this._setLive(msgOf(e), null, true); }

  private async _prep(b: DiscussionButton): Promise<DiscussionPlan | null> {
    try { this._plans.set(b.id, await this._ensure().prepare(this._req(b))); this._errs.delete(b.id); }
    catch (e) { this._plans.delete(b.id); this._errs.set(b.id, e); }
    this._paints.get(b.id)?.forEach((f) => f());
    return this._plans.get(b.id) ?? null;
  }

  /** A node that sends `b`: a real link for `open` plans, a button otherwise. Plans refresh before the click. */
  private _sendNode(b: DiscussionButton, text: string, cls: string, icon = false) {
    const holder = h('span', { class: 'hc' });
    const paint = () => {
      const p = this._plans.get(b.id), bad = this._errs.get(b.id);
      const link = p?.delivery.kind === 'open';
      let n = holder.firstElementChild as HTMLElement | null;
      const n0 = n;
      if (!n || (n.tagName === 'A') !== link) {
        const props = { class: cls, part: 'button', onclick: (e: Event) => this._click(b, e) };
        n = link ? h('a', props) : h('button', { type: 'button', ...props });
        n.append(...(icon ? [this._icon()] : []), h('span', { text }));
        const had = !!n0 && this.shadowRoot!.activeElement === n0;
        holder.replaceChildren(n);
        if (had) n.focus();
      }
      if (link && p!.delivery.kind === 'open') {
        const url = p!.delivery.url, web = /^https?:/i.test(url);
        n.setAttribute('href', url);
        web ? (n.setAttribute('target', '_blank'), n.setAttribute('rel', 'noopener noreferrer')) : (n.removeAttribute('target'), n.removeAttribute('rel'));
      }
      n.title = bad ? msgOf(bad) : '';
      (n as HTMLButtonElement).disabled = !!bad && !link;
    };
    const refresh = () => void this._prep(b);
    for (const ev of ['pointerdown', 'focusin', 'keydown', 'pointerover']) holder.addEventListener(ev, refresh);
    const set = this._paints.get(b.id) ?? new Set();
    set.add(paint); this._paints.set(b.id, set);
    paint(); refresh();
    return holder;
  }

  private _click(b: DiscussionButton, e: Event) {
    const plan = this._plans.get(b.id);
    if (!plan) { e.preventDefault(); void this._prep(b).then((p) => p && this._deliver(p)); return; }
    if (plan.delivery.kind !== 'open') return void this._deliver(plan);
    if (!this._emit('discuss-prepare', { plan }, true)) return e.preventDefault();
    this._done({ status: 'opened', plan, message: fill(this.msgs.opened, { target: plan.target.label }) });
  }
  private _deliver(plan: DiscussionPlan) {
    if (!this._emit('discuss-prepare', { plan }, true)) return;
    this._ensure().deliver(plan).then((r) => this._done(r), (e) => this._fail(e));
  }
  private _done(r: DiscussResult) {
    this._last = r.plan;
    this._emit('discuss-result', r);
    this._view = 'list';
    this._setLive(r.message, r.plan);
    if (this._isOpen() && this._av) { this._av = null; this._paintPanel(); this._focusFirst(); }
  }

  // ---- the live line: result and "Copy prompt" -----------------------------------------

  private _clearLive() { this._live!.hidden = true; this._live!.replaceChildren(); }
  private _setLive(text: string, plan: DiscussionPlan | null, error = false) {
    const live = this._live!, L = this.L;
    const copy = plan && h('button', { type: 'button', class: 'b', text: L.copyPrompt, onclick: (e: Event) => {
      const btn = e.target as HTMLElement;
      this._env.copy(plan.prompt).then(() => (btn.textContent = this.msgs.copiedPrompt), () => (btn.textContent = this.msgs.copyFailed));
    } });
    const close = this._pop && h('button', { type: 'button', class: 'b', text: L.close, onclick: () => { this._ret = true; this.hide(); } });
    live.replaceChildren(h('span', { class: error ? 'e' : '', text }), copy || '', close || '');
    live.hidden = false;
  }

  // ---- painting -----------------------------------------------------------------------

  private _paintArea() {
    const c = this._cfg();
    if (!this._area) return;
    this._paints.clear();
    const es = this._visible();
    const list = c.variant === 'button' ? es.slice(0, 1) : es;
    const lead = c.variant === 'row' && h('span', { class: 'lead' }, this._icon(), (c.label || this.L.discuss) + ':');
    this._area.replaceChildren(...(lead ? [lead] : []), ...list.map((e) =>
      c.variant === 'button' ? this._sendNode(e.button, c.label || this.L.discuss, 't' + (c.iconOnly ? ' i' : ''), true)
        : this._sendNode(e.button, e.button.name, 'b')));
  }

  private _paintPanel() {
    const pop = this._pop!, L = this.L, c = this._cfg();
    this._paints.clear();
    const close = h('button', { type: 'button', class: 'x', 'aria-label': L.close, title: L.close, onclick: () => { this._ret = true; this.hide(); } });
    close.innerHTML = CLOSE_SVG;
    const title = this._view === 'adjust' ? this._title : L.panelTitle;
    const head = h('div', { class: 'hd' }, h('h2', { tabindex: '-1', text: title }), close);
    const body = h('div', { class: 'bd' });
    pop.replaceChildren(head, this._live!, body);
    if (this._view === 'adjust') return void this._paintAdjust(body);
    this._av = null;
    const es = this._visible(), hidden = this._entries.filter((e) => !e.available).length;
    const note = (cls: string, t: string, extra?: HTMLElement) => body.append(h('p', { class: 'nt ' + cls, text: t }, extra));
    if (this._err) note('e', fill(L.storeError, { reason: this._err }));
    else if (c.custom && this._ensure().options.store?.status?.().backend === 'memory') note('w', L.notKept);
    if (hidden) note('w', fill(L.unavailable, { count: hidden }));
    for (const t of this._o.notices ?? []) note('w', t);
    if (this._notice) {
      const n = this._notice;
      note('', n.text, n.undo ? h('button', { type: 'button', text: L.undo, onclick: n.undo }) : undefined);
    }
    for (const e of es) {
      body.append(h('div', { class: 'li' }, this._sendNode(e.button, e.button.name, 'b'),
        h('button', { type: 'button', class: 'ad', part: 'adjust', text: L.adjust,
          'aria-label': `${L.adjust}: ${e.button.name}`, onclick: () => this._adjust(e) })));
    }
    if (c.custom && es.length) body.append(h('button', { type: 'button', class: 'nw', text: L.newButton, onclick: () => this._adjust(null) }));
    this._place();
  }

  private _adjust(e: ButtonEntry | null) {
    const base = (e?.button ?? this._visible()[0]?.button ?? this._builtins()[0])!;
    const custom = !!e && !e.builtin;
    this._draft = {
      id: custom ? base.id : null, name: custom ? base.name : '', target: base.target, prompt: base.prompt,
      model: base.model ?? '', effort: base.effort ?? '', content: this._cfg().content, saving: !e,
    };
    this._title = e ? `${this.L.adjust}: ${base.name}` : this.L.newButton;
    this._view = 'adjust'; this._clearLive(); this._paintPanel();
    (this._pop!.querySelector('h2') as HTMLElement).focus();
  }

  private _paintAdjust(body: HTMLElement) {
    const d = this._draft!, api = this._ensure();
    const av = (this._av = adjustView({
      L: this.L, limits: this._limits, draft: d, targets: api.options.targets ?? [],
      onChange: () => void this._recalc(),
      onSend: () => this._dplan && this._deliver(this._dplan),
      onSave: () => void this._save(), onDelete: () => void this._delete(),
      onBack: () => { this._view = 'list'; this._paintPanel(); (this._pop!.querySelector('h2') as HTMLElement).focus(); },
      onSaveAs: () => { d.saving = true; this._paintPanel(); (this._pop!.querySelector('input') as HTMLElement)?.focus(); },
    }));
    body.append(av.el);
    void this._recalc();
    this._place();
  }
  private async _recalc() {
    const d = this._draft!, tok = ++this._tok, av = this._av!;
    const b = { id: d.id ?? 'draft', name: d.name || 'Draft', target: d.target, prompt: d.prompt,
      ...(d.model ? { model: d.model } : {}), ...(d.effort ? { effort: d.effort } : {}) };
    try { const p = await this._ensure().prepare(this._req(b, d.content)); if (tok === this._tok) { this._dplan = p; av.update(p); } }
    catch (e) { if (tok === this._tok) { this._dplan = null; av.update(null, msgOf(e)); } }
  }
  private async _save() {
    const d = this._draft!, api = this._ensure();
    const input = { name: d.name, target: d.target, prompt: d.prompt, ...(d.model ? { model: d.model } : {}), ...(d.effort ? { effort: d.effort } : {}) };
    try {
      if (d.id) await api.updateButton(d.id, { ...input, model: d.model || undefined, effort: d.effort || undefined });
      else await api.createButton(input);
      await this._changed();
    } catch (e) { this._av?.error(msgOf(e)); this._emit('discuss-error', { error: e }); }
  }
  private async _delete() {
    const d = this._draft!, api = this._ensure();
    const snap = { name: d.name, target: d.target, prompt: d.prompt, ...(d.model ? { model: d.model } : {}), ...(d.effort ? { effort: d.effort } : {}) };
    try {
      await api.deleteButton(d.id!);
      this._notice = { text: this.L.deleted, undo: () => {
        clearTimeout(this._timer); this._notice = null;
        api.createButton(snap).then(() => this._changed(), (e) => this._fail(e));
      } };
      await this._changed(true);
      clearTimeout(this._timer);
      this._timer = setTimeout(() => { this._notice = null; if (this._isOpen() && this._view === 'list') this._paintPanel(); }, UNDO_MS);
    } catch (e) { this._av?.error(msgOf(e)); this._emit('discuss-error', { error: e }); }
  }
  private async _changed(keepNotice = false) {
    if (!keepNotice) this._notice = null;
    this._view = 'list'; this._av = null;
    await this.refresh();
    this._emit('discuss-buttons-change', { buttons: this._entries });
    this._paintPanel();
    (this._pop?.querySelector('h2') as HTMLElement | null)?.focus();
  }
}

/** Register the element. Does nothing when the tag is already defined. */
export function defineElement(): void {
  if (typeof customElements !== 'undefined' && !customElements.get(TAG)) customElements.define(TAG, DiscussWithAIElement);
}

/** Create an element with these options inside `host` and return it. */
export function mount(host: Element, options: ElementOptions = {}): DiscussWithAIElement {
  defineElement();
  const el = document.createElement(TAG) as DiscussWithAIElement;
  el.options = options;
  host.append(el);
  return el;
}
