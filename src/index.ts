// SPDX-License-Identifier: MIT
/**
 * discuss-with-ai core: a "Discuss with AI" button for any web page. `prepare` turns the page
 * and a button into a plan; `deliver` carries it out; `discuss` does both. Zero dependencies;
 * nothing here touches `window` or `document` at import time.
 */
export type * from './types';
export { DiscussError } from './errors';
export { DEFAULT_LIMITS, DEFAULT_PROMPT, DEFAULT_STORAGE_KEY, MESSAGES } from './defaults';
export { renderTemplate, templateVars } from './template';
export { stripInvisible } from './sanitize';
export { chainResolvers, currentPage, isLocalAddress, mainText } from './source';
export {
  BUILTIN_BUTTONS,
  CLAUDE_TARGET,
  CLAUDE_CODE_TARGET,
  COPY_TARGET,
  CORE_TARGETS,
  buttonsForTargets,
  findTarget,
} from './targets-core';
export { shellQuote } from './link';
export { prepare } from './prepare';
export { browserEnv, deliver } from './deliver';
export { createDiscussWithAI, discuss } from './discuss';
export { BUTTON_SCHEMA, buttonChecker } from './schema';
export { createDocumentStore, createLocalStorageStore, localStorageDocument } from './store';
export { copyButtons, withFallback } from './fallback';
export type { CopyOptions, CopyResult, FallbackOptions, FallbackStore } from './fallback';
export { createButton, deleteButton, listButtons, updateButton } from './buttons';
