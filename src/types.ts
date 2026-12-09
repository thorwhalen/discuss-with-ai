/**
 * discuss-with-ai: the complete public type surface (design of 2026-12-09, v0.1.0).
 *
 * This file is the contract the build works from. Sections 1 to 9 become `src/types.ts`
 * verbatim (types only, no runtime). Sections 10 to 18 declare the runtime exports of each
 * entry point with `export declare`; the builder replaces each declaration with its
 * implementation in the module named in the section header and must not change a name,
 * a parameter or a default without updating `design/API.md`.
 *
 * Conventions: every record that is stored or shipped as data is JSON-able and has a JSON
 * Schema (section 9 and `discuss-with-ai/schemas`). Functions never read `window`,
 * `document`, `location`, `navigator` or `localStorage` at import time, only when called,
 * and only when the caller did not pass the value explicitly.
 */

// =====================================================================================
// 1. Targets (records; JSON-able except `send`)
// =====================================================================================

/**
 * How a target receives the prompt.
 * - `prefill-url`: open a URL or URI that carries the prompt (https or a custom scheme).
 * - `copy-then-open`: copy the prompt, then open `openUrl` (or nothing) so the person pastes it.
 * - `copy-command`: copy a shell command that starts the tool with the prompt as its first turn.
 * - `share`: hand the prompt to the operating system's share sheet (`navigator.share`).
 * - `function`: call `send`; anything the host wants (its own assistant, an iframe, a test).
 */
export type TargetKind = 'prefill-url' | 'copy-then-open' | 'copy-command' | 'share' | 'function';

/**
 * What the destination does with the prompt once it arrives.
 * - `prefill`: the text waits in the composer; the person sends it.
 * - `confirm-dialog`: the product asks "send this message?" first.
 * - `paste`: nothing arrives by itself; the person pastes (and, for a command, runs) it.
 * - `auto-send`: the product submits at once. Allowed in data so a record can document it;
 *   `prepare` refuses to deliver to such a target (`DiscussError` code `auto-send-refused`).
 * - `unknown`: `share` and `function` targets.
 */
export type Arrival = 'prefill' | 'confirm-dialog' | 'paste' | 'auto-send' | 'unknown';

/** Whether a target really uses a parameter that is passed to it. */
export type Honoured = 'yes' | 'app-only' | 'no' | 'unverified';

/** How a target record was established. `broken` records are delivered by copy, never by link. */
export type TargetStatus = 'live-verified' | 'documented' | 'community' | 'broken';

/** One option a target may accept (`model`, `effort`, `temporary-chat`, `cwd`, ...). */
export interface TargetParam {
  /** Sent only when `yes` or `app-only`; `no` and `unverified` are reported, never sent. */
  honoured: Honoured;
  /**
   * The query-parameter name (`prefill-url`) or the flag name without dashes (`copy-command`).
   * Required when `honoured` is `yes` or `app-only`.
   */
  name?: string;
  /** Suggested values for a picker. Free text stays allowed. */
  values?: string[];
  /** One sentence of provenance, e.g. "model= ignored in a live check, 2026-12-09". */
  note?: string;
}

/** The data of a target: everything except the function of a `function` target. */
export interface TargetRecord {
  /** Stable id, `^[a-z][a-z0-9-]{0,31}$`. Custom buttons refer to a target by this id. */
  id: string;
  /** The product's name as it follows "With": `Claude AI`, `Claude Code`, `ChatGPT`. */
  label: string;
  kind: TargetKind;
  /**
   * `prefill-url`: a URL or URI containing `{prompt}` exactly once.
   * `copy-command`: a command line containing `{prompt}` exactly once and `{flags}` at most once.
   * Absent for the other kinds.
   */
  template?: string;
  /**
   * `copy-then-open`: the page to open after copying (absent: copy only).
   * `prefill-url`: the page to open when the prompt is too long for a link.
   */
  openUrl?: string;
  arrival: Arrival;
  /** Options by name. The core itself only knows `model` and `effort`; any other name is passed through. */
  params?: Record<string, TargetParam>;
  /** Longest prompt (in characters, before encoding) the target accepts in a link. */
  maxPromptChars?: number;
  /** Longest whole URL for this target; overrides `Limits.maxUrlLength` (http and https templates only). */
  maxUrlLength?: number;
  /** Where the target works. Absent: everywhere. */
  platforms?: Array<'desktop' | 'mobile'>;
  /** True when an app or a URI handler must be installed. The page cannot detect it. */
  needsInstall?: boolean;
  /** `anthropic`, `openai`, `google`, `xai`, ... or absent for generic targets. */
  vendor?: string;
  /** One sentence shown as a warning whenever the target is used. */
  caveat?: string;
  status: TargetStatus;
  /** The date the record was last checked, `YYYY-MM-DD`. */
  verifiedOn: string;
  /** Public URLs of the documentation or reports the record rests on. */
  refs?: string[];
}

/** What a `function` target receives. */
export interface DiscussPayload {
  prompt: string;
  source: PageSource;
  /** The options that were set (`model`, `effort`, ...), whether or not the target declares them. */
  options: Record<string, string>;
  target: TargetRecord;
  button: DiscussionButton | null;
}

/** The function of a `function` target. Called synchronously inside the click that triggered delivery. */
export type TargetFunction = (payload: DiscussPayload, env: BrowserEnv) => void | Promise<void>;

/** A target as the core uses it: a record, plus `send` when (and only when) `kind` is `function`. */
export interface Target extends TargetRecord {
  send?: TargetFunction;
}

// =====================================================================================
// 2. Discussion buttons and prompt templates (records; JSON-able)
// =====================================================================================

/**
 * A named discussion button: where to send, what to say, and the model and effort wanted.
 * Stored records carry no URL: a button can only send to a target the host offers.
 * Unknown extra fields are kept on update (forward compatibility), never stripped.
 */
export interface DiscussionButton {
  /** `^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$`. A built-in button's id is its target's id. */
  id: string;
  /** What the button says. 1 to `Limits.maxNameLength` (24) characters, one line. */
  name: string;
  /** A target id. */
  target: string;
  /** The prompt template (section 4 of API.md). 1 to `Limits.maxPromptLength` (2000) characters. */
  prompt: string;
  /** `^[A-Za-z0-9][A-Za-z0-9._:\[\]-]{0,63}$`: an alias (`opus`) or a full model id. */
  model?: string;
  /** `^[a-z][a-z0-9-]{0,23}$`: `low`, `medium`, `high`, ... (the levels depend on the model). */
  effort?: string;
  /** ISO 8601 date-time, set by `createButton`. Custom buttons are listed oldest first. */
  createdAt?: string;
}

/** A button as `listButtons` returns it. */
export interface ButtonEntry {
  button: DiscussionButton;
  /** True for the host's fixed buttons: shown first, never stored, never editable. */
  builtin: boolean;
  /** False when the button's target is not among the host's targets (shown disabled or hidden). */
  available: boolean;
}

/** What `createButton` takes: a button without the fields the core fills in. */
export type NewButton = Omit<DiscussionButton, 'id' | 'createdAt'> & { id?: string };

/** A ready-made prompt, or a snippet to append to one. Data only. */
export interface PromptTemplate {
  /** `^[a-z][a-z0-9-]{0,31}$`. */
  id: string;
  /** Short enough to be a button name (at most 24 characters). */
  name: string;
  /** `prompt`: a whole template. `snippet`: one sentence appended to a template after a space. */
  kind: 'prompt' | 'snippet';
  template: string;
  /** One line saying when to use it. */
  description?: string;
}

// =====================================================================================
// 3. The page: source, resolver, extractor
// =====================================================================================

/** What is known about the page being discussed. */
export interface PageSource {
  /** The page's own address: `{url}`. */
  url: string;
  /**
   * What the AI is told to read: `{source}` in link mode. A URL by default (the page's, or a
   * Markdown twin), but any noun phrase is allowed, e.g. "the output of `mytool show <url>`".
   */
  source: string;
  /** `{title}`. */
  title: string;
  /** `private` means a hosted AI cannot fetch `url`. Default `unknown`. */
  visibility: 'public' | 'private' | 'unknown';
  /** Target ids that can read a private source anyway (a local tool, a connector). */
  reachableBy?: readonly string[];
  /** `{lang}`: the page language (BCP 47). */
  lang?: string;
  /** Extra template variables, `{name}` each. They never override the standard ones. */
  vars?: Record<string, string>;
}

/** Page data the caller states instead of letting the core read it from the DOM. */
export interface PageInput {
  url?: string;
  title?: string;
  /** The selected text. Renderers capture it on `pointerdown`, before focus moves. */
  selection?: string;
  /** The page text, already extracted. When given, `extract` is not called. */
  text?: string;
  lang?: string;
  /** The document to read from. Default `globalThis.document` when it exists. */
  document?: Document;
}

/** What a resolver or an extractor is given. */
export interface PageEnv {
  url: string;
  /** Absent outside a browser. */
  document: Document | undefined;
  /** The target the prompt is being built for, so a source can differ per target. */
  target: TargetRecord;
  button: DiscussionButton | null;
}

/**
 * Seam 1. Turns the page into a source. `base` is always `currentPage(env)` (or the previous
 * resolver's result in a chain); return it changed or unchanged. May be async, but an async
 * resolver means `prepare` must run before the click (see `discuss`).
 */
export type SourceResolver = (env: PageEnv, base: PageSource) => PageSource | Promise<PageSource>;

/** Seam 2. Returns the page's text (plain text or Markdown), never HTML. */
export type TextExtractor = (env: PageEnv) => string | Promise<string>;

// =====================================================================================
// 4. Prompts
// =====================================================================================

/** How the page reaches the AI: a link it reads, or the page's text inside the prompt. */
export type ContentMode = 'link' | 'text';

/** What a prompt function is given. */
export interface PromptContext {
  source: PageSource;
  target: TargetRecord;
  content: ContentMode;
  /** The values `renderTemplate` would use: `source`, `url`, `title`, `lang`, `text`, `selection`, extras. */
  vars: Record<string, string>;
}

/** The function form of a prompt, for hosts that need logic. Its result is still sanitized. */
export type PromptFunction = (ctx: PromptContext) => string;

// =====================================================================================
// 5. The plan and the result
// =====================================================================================

/** The page data a prompt contains, i.e. what leaves the page. */
export type PageDatum = 'url' | 'title' | 'text' | 'selection';

/** What `deliver` will do. Fully determined by `prepare`; `deliver` makes no decision. */
export type Delivery =
  | { kind: 'open'; url: string }
  | { kind: 'copy'; text: string; what: 'prompt' | 'command'; thenOpen?: string }
  | { kind: 'share'; data: { title?: string; text: string } }
  | { kind: 'function' };

export type WarningCode =
  | 'overflow-fallback'
  | 'private-source'
  | 'param-not-sent'
  | 'param-app-only'
  | 'text-truncated'
  | 'needs-install'
  | 'unverified-target'
  | 'target-caveat'
  | 'share-unavailable'
  | 'unfilled-placeholder';

export interface PlanWarning {
  code: WarningCode;
  /** A sentence for the person, built from `Messages`. */
  message: string;
  /** The option name, for `param-not-sent` and `param-app-only`. */
  param?: string;
}

/** One option of a plan and what happens to it. */
export interface PlanOption {
  name: string;
  value: string;
  honoured: Honoured;
  /** True when the value is in the URL or the command. */
  sent: boolean;
}

/** Everything `prepare` decided. JSON-able except `target.send`. */
export interface DiscussionPlan {
  button: DiscussionButton | null;
  target: Target;
  source: PageSource;
  content: ContentMode;
  /** The final prompt: rendered, delimited, sanitized. */
  prompt: string;
  delivery: Delivery;
  options: PlanOption[];
  leaves: PageDatum[];
  warnings: PlanWarning[];
}

export type DiscussStatus =
  | 'opened'
  | 'copied-and-opened'
  | 'copied'
  | 'shared'
  | 'sent'
  | 'cancelled'
  | 'failed';

export interface DiscussResult {
  status: DiscussStatus;
  plan: DiscussionPlan;
  /** A sentence for the person, built from `Messages`. */
  message: string;
  /** Set when the clipboard write failed although the page was opened. */
  fallback?: 'copy-failed';
  /** The underlying error for `failed` and `copy-failed`. */
  error?: unknown;
}

// =====================================================================================
// 6. Storage (seam 4)
// =====================================================================================

/**
 * Where custom buttons are kept. A structural subset of zodal's `DataProvider<T>`
 * (`@zodal/store`), so any zodal provider can be passed as it is, with no adapter.
 * Semantics are zodal's: `create` assigns an id when there is none and rejects when the id
 * exists; `update` shallow-merges and rejects when the id is missing; `delete` rejects when
 * the id is missing. The core calls `getList({})` and sorts in the browser.
 */
export interface ButtonStore<T = DiscussionButton> {
  getList(params: Record<string, never>): Promise<{ data: T[]; total: number }>;
  create(data: Partial<T>): Promise<T>;
  update(id: string, data: Partial<T>): Promise<T>;
  delete(id: string): Promise<void>;
  /** Optional, as in `@zodal/store-localstorage`: `memory` means nothing outlives the page. */
  status?(): { backend: string };
}

/** One JSON value that holds the whole list: a localStorage key, a prefs section, a user document. */
export interface JsonDocument<T> {
  /** `null` or `undefined` when nothing is stored yet. */
  read(): T | null | undefined | Promise<T | null | undefined>;
  write(value: T): void | Promise<void>;
  /** Reported by the store's `status()`. Default `custom`. */
  backend?: string;
}

/** A Zod-shaped checker without Zod. Fits enlace-store's `DocSchema<T>` and acture's `ParamSchema<T>`. */
export interface RecordSchema<T> {
  /** The JSON Schema (draft 2020-12) this checker enforces. */
  readonly jsonSchema: Record<string, unknown>;
  safeParse(input: unknown): { success: true; data: T } | { success: false; error: { issues: Issue[] } };
  /** Throws `DiscussError` (`invalid-button`) with the issues. */
  parse(input: unknown): T;
}

export interface Issue {
  path: ReadonlyArray<string | number>;
  message: string;
}

// =====================================================================================
// 7. Browser effects (seam 5), limits, messages
// =====================================================================================

/** The three things delivery does to the outside world. */
export interface BrowserEnv {
  /**
   * Open `url`. http and https open a new tab without opener or referrer; any other scheme
   * is handed to the operating system in the current tab. Cannot report a blocked popup or
   * a missing handler, which is why renderers always offer "Copy prompt" afterwards.
   */
  open(url: string): void;
  /** Start writing `text` to the clipboard synchronously; the promise settles when it is written. */
  copy(text: string): Promise<void>;
  /** Absent when the platform has no share sheet. Rejects with an `AbortError` when dismissed. */
  share?(data: { title?: string; text: string }): Promise<void>;
}

export interface Limits {
  /** Longest button name. Default 24. */
  maxNameLength: number;
  /** Longest stored prompt template. Default 2000. */
  maxPromptLength: number;
  /** Most custom buttons. Default 20. */
  maxButtons: number;
  /** Longest http or https URL before falling back to copy. Default 2000. */
  maxUrlLength: number;
  /** Longest page text put in a prompt; longer text is cut and a warning is added. Default 20000. */
  maxTextChars: number;
  /** Longest title put in a prompt. Default 200. */
  maxTitleChars: number;
}

/** The sentences the core produces (results and warnings). `{target}`, `{param}`, `{value}`, `{max}`, `{names}` are filled in. */
export interface Messages {
  opened: string;
  copiedAndOpened: string;
  copiedPrompt: string;
  copiedCommand: string;
  copyFailed: string;
  shared: string;
  cancelled: string;
  sent: string;
  failed: string;
  warnOverflow: string;
  warnPrivate: string;
  warnParamNotSent: string;
  warnParamAppOnly: string;
  warnTruncated: string;
  warnNeedsInstall: string;
  warnUnverified: string;
  warnShareUnavailable: string;
  warnPlaceholder: string;
  /** The phrase `{source}` becomes in text mode. Default `the document above`. */
  sourcePhrase: string;
  /** The lines put before the document in text mode; contains `{title}` and `{text}`. */
  textPreamble: string;
}

// =====================================================================================
// 8. Requests, options, errors, the facade
// =====================================================================================

/** What to discuss and how; changes from click to click. Every field is optional. */
export interface DiscussRequest {
  /** A button id (built-in or stored) or a record. Default: the first built-in button. */
  button?: string | DiscussionButton;
  /** Overrides the button's target: an id among `options.targets`, or a target. */
  target?: string | Target;
  /** Overrides the button's prompt: a template, or a function. */
  prompt?: string | PromptFunction;
  /** Overrides the button's model. */
  model?: string;
  /** Overrides the button's effort. */
  effort?: string;
  /** Other options by name (`temporary-chat`, `cwd`, `repo`, ...), sent only where the target honours them. */
  options?: Record<string, string>;
  /** Default `link`. `text` is never chosen automatically. */
  content?: ContentMode;
  /** Page data stated by the caller; anything absent is read from the DOM. */
  page?: PageInput;
}

/** How this site does it; usually constant for a page. Rows 1 to 5 are the seams. */
export interface DiscussOptions {
  /** Seam 1. Default `currentPage`. */
  source?: SourceResolver;
  /** Seam 2. Default `mainText`. */
  extract?: TextExtractor;
  /** Seam 3. Default `CORE_TARGETS`. */
  targets?: readonly Target[];
  /** Seam 4. Default `createLocalStorageStore()`. */
  store?: ButtonStore;
  /** Seam 5. Default `browserEnv()`. */
  env?: BrowserEnv;
  /** The fixed buttons the site offers. Default `BUILTIN_BUTTONS` (With Claude AI, With Claude Code). */
  builtinButtons?: readonly DiscussionButton[];
  /** Default `DEFAULT_LIMITS`; given fields override. */
  limits?: Partial<Limits>;
  /** Default `MESSAGES` (English); given fields override. */
  messages?: Partial<Messages>;
}

export type DiscussErrorCode =
  | 'no-page'
  | 'unknown-target'
  | 'unknown-button'
  | 'invalid-target'
  | 'auto-send-refused'
  | 'unsafe-url'
  | 'no-selection'
  | 'no-text'
  | 'not-deliverable'
  | 'invalid-button'
  | 'name-taken'
  | 'builtin-readonly'
  | 'too-many-buttons'
  | 'store-corrupt';

/** Every error the package throws on purpose. Errors from a host's store or resolver pass through unchanged. */
export declare class DiscussError extends Error {
  readonly name: 'DiscussError';
  readonly code: DiscussErrorCode;
  /** `invalid-button`: the issues. Otherwise whatever helps (`{ id }`, `{ url }`). */
  readonly details?: unknown;
  constructor(code: DiscussErrorCode, message: string, details?: unknown);
}

/** The core's functions with one set of options applied. */
export interface DiscussWithAI {
  readonly options: Readonly<DiscussOptions>;
  prepare(request?: DiscussRequest): Promise<DiscussionPlan>;
  deliver(plan: DiscussionPlan): Promise<DiscussResult>;
  discuss(request?: DiscussRequest): Promise<DiscussResult>;
  listButtons(): Promise<ButtonEntry[]>;
  createButton(input: NewButton): Promise<DiscussionButton>;
  updateButton(id: string, patch: Partial<NewButton>): Promise<DiscussionButton>;
  deleteButton(id: string): Promise<void>;
}

// =====================================================================================
// 9. JSON Schemas (objects; also emitted as files under schemas/)
// =====================================================================================

