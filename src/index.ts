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
  CLAUDE,
  CLAUDE_CODE,
  COPY,
  CORE_TARGETS,
  buttonsForTargets,
  findTarget,
} from './targets-core';
export { shellQuote } from './link';
export { prepare } from './prepare';
export { browserEnv, deliver } from './deliver';
export { createDiscussWithAI, discuss } from './discuss';
export { DISCUSSION_BUTTON_SCHEMA, buttonSchema, discussionButtonSchema } from './schema';
export { createDocumentStore, createLocalStorageStore, localStorageDocument } from './store';
export { createButton, deleteButton, listButtons, updateButton } from './buttons';
