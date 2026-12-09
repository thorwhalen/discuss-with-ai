// SPDX-License-Identifier: MIT
/**
 * The three targets the core ships (Claude AI, Claude Code, Copy prompt), lookup, and the
 * built-in buttons made from targets. The rest live in `discuss-with-ai/targets`.
 */
import { DEFAULT_PROMPT } from './defaults';
import type { DiscussionButton, Target, TargetRecord } from './types';

/** Claude AI on the web: `claude.ai/new?q=`. */
export const CLAUDE_TARGET: TargetRecord = {
  id: 'claude',
  label: 'Claude AI',
  kind: 'prefill-url',
  template: 'https://claude.ai/new?q={prompt}',
  openUrl: 'https://claude.ai/new',
  arrival: 'prefill',
  params: {
    model: { honored: 'no', note: 'model= ignored in a live check, 2026-12-09' },
    effort: { honored: 'no' },
  },
  vendor: 'anthropic',
  status: 'live-verified',
  verifiedOn: '2026-12-09',
  refs: ['https://github.com/anthropics/claude-code/issues/8827'],
};

/** Claude Code on the web: `claude.ai/code/new?q=`. */
export const CLAUDE_CODE_TARGET: TargetRecord = {
  id: 'claude-code',
  label: 'Claude Code',
  kind: 'prefill-url',
  template: 'https://claude.ai/code/new?q={prompt}',
  openUrl: 'https://claude.ai/code/new',
  arrival: 'prefill',
  params: {
    model: {
      honored: 'app-only',
      name: 'model',
      note: 'a full model id; read by the Claude mobile app, ignored by the browser',
    },
    effort: { honored: 'no' },
  },
  vendor: 'anthropic',
  caveat: 'Needs a plan with Claude Code. A cloud session may not be able to fetch this page.',
  status: 'live-verified',
  verifiedOn: '2026-12-09',
  refs: ['https://code.claude.com/docs/en/web-quickstart', 'https://code.claude.com/docs/en/mobile'],
};

/** Copy the prompt and nothing else. */
export const COPY_TARGET: TargetRecord = {
  id: 'copy',
  label: 'Copy prompt',
  kind: 'copy-then-open',
  arrival: 'paste',
  status: 'documented',
  verifiedOn: '2026-12-09',
};

/** The targets of the default `targets` option. */
export const CORE_TARGETS: readonly TargetRecord[] = [CLAUDE_TARGET, CLAUDE_CODE_TARGET, COPY_TARGET];

/** The target with this id, or `undefined`. */
export const findTarget = (id: string, targets: readonly Target[] = CORE_TARGETS): Target | undefined =>
  targets.find((t) => t.id === id);

/** One button per target: id is the target's id, name is `With <label>`. */
export const buttonsForTargets = (
  targets: readonly TargetRecord[],
  options: { prompt?: string } = {},
): DiscussionButton[] =>
  targets.map((t) => ({
    id: t.id,
    name: 'With ' + t.label,
    target: t.id,
    prompt: options.prompt ?? DEFAULT_PROMPT,
  }));

/** The fixed buttons of the default `builtinButtons` option: With Claude AI, With Claude Code. */
export const BUILTIN_BUTTONS: readonly DiscussionButton[] = buttonsForTargets([CLAUDE_TARGET, CLAUDE_CODE_TARGET]);
