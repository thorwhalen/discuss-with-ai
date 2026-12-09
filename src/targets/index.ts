// SPDX-License-Identifier: MIT
/**
 * discuss-with-ai/targets: nine more target records beyond the three the core ships, and
 * `TARGETS` (all twelve, in design order). Every record's `status` and `verifiedOn` follow
 * the evidence in docs/research (00-synthesis, 05-live-prefill-check): never claimed
 * live-verified unless observed on 2026-12-09.
 */
import type { TargetRecord } from '../types.js';
import { CLAUDE_TARGET, CLAUDE_CODE_TARGET, COPY_TARGET } from '../targets-core.js';

const VERIFIED_ON = '2026-12-09';
const DESKTOP_APP_REF = 'https://support.claude.com/en/articles/14729294-open-claude-desktop-with-a-link';

/** Claude Desktop, chat, through a `claude://` link. */
export const CLAUDE_DESKTOP: TargetRecord = {
  id: 'claude-desktop',
  label: 'Claude Desktop',
  kind: 'prefill-url',
  template: 'claude://claude.ai/new?q={prompt}',
  arrival: 'prefill',
  maxPromptChars: 14000,
  platforms: ['desktop'],
  needsInstall: true,
  vendor: 'anthropic',
  status: 'documented',
  verifiedOn: VERIFIED_ON,
  refs: [DESKTOP_APP_REF],
};

/** Claude Desktop, Code tab, through a `claude://` link. */
export const CLAUDE_CODE_DESKTOP: TargetRecord = {
  id: 'claude-code-desktop',
  label: 'Claude Code app',
  kind: 'prefill-url',
  template: 'claude://code/new?q={prompt}',
  arrival: 'prefill',
  params: { folder: { honored: 'yes', name: 'folder', note: 'An absolute path; a link with a folder triggers a trust dialog.' } },
  maxPromptChars: 14000,
  platforms: ['desktop'],
  needsInstall: true,
  vendor: 'anthropic',
  status: 'documented',
  verifiedOn: VERIFIED_ON,
  refs: [DESKTOP_APP_REF],
};

/** Claude Code in a terminal, through a `claude-cli://` link. */
export const CLAUDE_CODE_TERMINAL: TargetRecord = {
  id: 'claude-code-terminal',
  label: 'Claude Code CLI',
  kind: 'prefill-url',
  template: 'claude-cli://open?q={prompt}',
  arrival: 'prefill',
  params: {
    cwd: { honored: 'yes', name: 'cwd', note: 'An absolute path.' },
    repo: { honored: 'yes', name: 'repo', note: 'owner/name.' },
  },
  maxPromptChars: 5000,
  platforms: ['desktop'],
  needsInstall: true,
  vendor: 'anthropic',
  caveat: 'Opens only after Claude Code has been used once in a terminal.',
  status: 'documented',
  verifiedOn: VERIFIED_ON,
  refs: ['https://code.claude.com/docs/en/deep-links'],
};

/** Claude Code in VS Code, through a `vscode://` link. */
export const CLAUDE_CODE_VSCODE: TargetRecord = {
  id: 'claude-code-vscode',
  label: 'Claude Code VS Code',
  kind: 'prefill-url',
  template: 'vscode://anthropic.claude-code/open?prompt={prompt}',
  arrival: 'prefill',
  platforms: ['desktop'],
  needsInstall: true,
  vendor: 'anthropic',
  status: 'documented',
  verifiedOn: VERIFIED_ON,
  refs: ['https://code.claude.com/docs/en/vs-code'],
};

/** A copied `claude` command: the only route that carries model and effort. */
export const CLAUDE_CODE_COMMAND: TargetRecord = {
  id: 'claude-code-command',
  label: 'Claude Code command',
  kind: 'copy-command',
  template: 'claude{flags} {prompt}',
  arrival: 'paste',
  params: {
    model: { honored: 'yes', name: 'model', values: ['sonnet', 'opus', 'haiku', 'fable'], note: 'An alias or a full model id.' },
    effort: {
      honored: 'yes',
      name: 'effort',
      values: ['low', 'medium', 'high', 'xhigh', 'max'],
      note: 'The levels depend on the model.',
    },
  },
  platforms: ['desktop'],
  vendor: 'anthropic',
  status: 'documented',
  verifiedOn: VERIFIED_ON,
  refs: ['https://code.claude.com/docs/en/cli-reference'],
};

/** ChatGPT on the web. */
export const CHATGPT: TargetRecord = {
  id: 'chatgpt',
  label: 'ChatGPT',
  kind: 'prefill-url',
  template: 'https://chatgpt.com/?q={prompt}',
  openUrl: 'https://chatgpt.com/',
  arrival: 'prefill',
  params: {
    'temporary-chat': {
      honored: 'yes',
      name: 'temporary-chat',
      values: ['true'],
      note: 'Honored in a live check, 2026-12-09.',
    },
    model: { honored: 'unverified', note: 'Not verifiable in the composer in a live check, 2026-12-09.' },
  },
  vendor: 'openai',
  caveat: 'ChatGPT may send the prompt at once if you are signed out.',
  status: 'live-verified',
  verifiedOn: VERIFIED_ON,
  refs: ['https://www.tenable.com/security/research/tra-2025-22'],
};

/** Grok on the web: shows a "Send this message?" dialog (live-verified). */
export const GROK: TargetRecord = {
  id: 'grok',
  label: 'Grok',
  kind: 'prefill-url',
  template: 'https://grok.com/?q={prompt}',
  openUrl: 'https://grok.com/',
  arrival: 'confirm-dialog',
  vendor: 'xai',
  status: 'live-verified',
  verifiedOn: VERIFIED_ON,
};

/** Gemini: `q` is ignored (live-verified), so the prompt is copied and the app opened. */
export const GEMINI: TargetRecord = {
  id: 'gemini',
  label: 'Gemini',
  kind: 'copy-then-open',
  openUrl: 'https://gemini.google.com/app',
  arrival: 'paste',
  vendor: 'google',
  status: 'live-verified',
  verifiedOn: VERIFIED_ON,
};

/** The operating system's share sheet (`navigator.share`). */
export const SHARE: TargetRecord = {
  id: 'share',
  label: 'Share',
  kind: 'share',
  arrival: 'unknown',
  status: 'documented',
  verifiedOn: VERIFIED_ON,
  refs: ['https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share'],
};

/** All twelve shipped targets, in design order. */
export const TARGETS: readonly TargetRecord[] = [
  CLAUDE_TARGET,
  CLAUDE_CODE_TARGET,
  COPY_TARGET,
  CLAUDE_DESKTOP,
  CLAUDE_CODE_DESKTOP,
  CLAUDE_CODE_TERMINAL,
  CLAUDE_CODE_VSCODE,
  CLAUDE_CODE_COMMAND,
  CHATGPT,
  GROK,
  GEMINI,
  SHARE,
];

export { CLAUDE_TARGET, CLAUDE_CODE_TARGET, COPY_TARGET };
