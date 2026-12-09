// SPDX-License-Identifier: MIT
/**
 * `discuss` is `prepare` then `deliver` in one call, and `createDiscussWithAI` applies one
 * set of options to all the core's functions. `discuss` keeps the click rule: when nothing in
 * `prepare` is asynchronous it never awaits before `deliver` starts its effects.
 */
import { createButton, deleteButton, listButtons, updateButton } from './buttons';
import { deliver } from './deliver';
import { prepare, prepareMaybe } from './prepare';
import type { DiscussOptions, DiscussRequest, DiscussResult, DiscussWithAI } from './types';

/** Prepares and delivers. Call it inside the click; see the click rule in the design. */
export function discuss(request?: DiscussRequest, options: DiscussOptions = {}): Promise<DiscussResult> {
  try {
    const plan = prepareMaybe(request, options);
    return plan instanceof Promise ? plan.then((p) => deliver(p, options)) : deliver(plan, options);
  } catch (error) {
    return Promise.reject(error);
  }
}

/** The core's functions with `options` applied once. */
export function createDiscussWithAI(options: DiscussOptions = {}): DiscussWithAI {
  return {
    options,
    prepare: (r) => prepare(r, options),
    deliver: (plan) => deliver(plan, options),
    discuss: (r) => discuss(r, options),
    listButtons: () => listButtons(options),
    createButton: (b) => createButton(b, options),
    updateButton: (id, patch) => updateButton(id, patch, options),
    deleteButton: (id) => deleteButton(id, options),
  };
}
