// SPDX-License-Identifier: MIT
/** Types of the element entry: the words of the interface, the element options and its events. */
import type {
  ButtonEntry, ContentMode, DiscussOptions, DiscussResult, DiscussionPlan, PageInput,
} from '../types';

export type ElementVariant = 'panel' | 'button' | 'row';

/** The words of the element's own interface (not the result sentences, which are `Messages`). */
export interface Labels {
  discuss: string;
  panelTitle: string;
  close: string;
  adjust: string;
  target: string;
  prompt: string;
  model: string;
  effort: string;
  sentTag: string;
  appOnlyTag: string;
  notSentTag: string;
  leaves: string;
  preview: string;
  send: string;
  saveAsButton: string;
  save: string;
  cancel: string;
  delete: string;
  deleted: string;
  undo: string;
  buttonName: string;
  newButton: string;
  copyPrompt: string;
  sendText: string;
  notKept: string;
  /** `{count}` is filled in. */
  unavailable: string;
  /** `{reason}` is filled in. */
  storeError: string;
  /** Shown instead of the model and effort fields when the target honors neither; `{target}` is filled in. */
  chooseThere: string;
  /** What each kind of page data is called in the "leaves this page" line. */
  leaveWords: Record<string, string>;
}

/** Everything an element can be given. Attributes cover the plain values; `options` carries the rest. */
export interface ElementOptions extends DiscussOptions {
  variant?: ElementVariant;
  /** Target ids to offer, resolved against `targets` (else every shipped target): the allowlist, and one fixed button per id unless `builtinButtons` is given. Default: the core's `CORE_TARGETS`, with Claude AI and Claude Code as the fixed buttons. */
  targetIds?: readonly string[];
  /** Button ids to show, in order. Default: every built-in, then every custom button. */
  buttonIds?: readonly string[];
  /** Show stored buttons and the editor. Default true. */
  custom?: boolean;
  /** The trigger's text. Default `Discuss with AI`. */
  label?: string;
  /** Hide the trigger's text (it stays as the accessible name). Default false. */
  iconOnly?: boolean;
  /** Render no trigger; the host opens the panel with `show(anchor)`. Default false. */
  noTrigger?: boolean;
  /** Default content mode. Default `link`. */
  content?: ContentMode;
  /** Replaces the prompt of the derived fixed buttons. */
  prompt?: string;
  page?: PageInput;
  labels?: Partial<Labels>;
  /** One-line notices shown at the top of the panel's list, e.g. to say which destinations this page does not offer ("Claude Code: on a computer"). */
  notices?: readonly string[];
  /** The localStorage key of the default store. */
  storageKey?: string;
  /** `light` or `dark` forces the panel's scheme; default follows the system. */
  scheme?: 'light' | 'dark';
}

/** `discuss-prepare` is cancelable; the others are not. All bubble and are composed. */
export interface DiscussElementEventMap {
  'discuss-prepare': CustomEvent<{ plan: DiscussionPlan }>;
  'discuss-result': CustomEvent<DiscussResult>;
  'discuss-buttons-change': CustomEvent<{ buttons: ButtonEntry[] }>;
  'discuss-error': CustomEvent<{ error: unknown }>;
}
