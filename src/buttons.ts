// SPDX-License-Identifier: MIT
/**
 * Custom buttons: list (fixed buttons first, then valid stored ones), create, update, delete.
 * Stored data is checked on the way in and on the way out; invalid stored records are skipped,
 * never deleted or overwritten. Errors from a host's store pass through unchanged.
 */
import { limitsOf } from './defaults';
import { DiscussError } from './errors';
import { stripInvisible } from './sanitize';
import { buttonChecker } from './schema';
import { defaultStore, newId } from './store';
import { BUILTIN_BUTTONS, CORE_TARGETS, buttonsForTargets, findTarget } from './targets-core';
import type { ButtonEntry, ButtonStore, DiscussionButton, DiscussOptions, NewButton } from './types';

/** The fixed buttons: `builtinButtons`, else one per `targets` when given, else Claude AI and Claude Code. */
export const builtinsOf = (o?: DiscussOptions): readonly DiscussionButton[] =>
  o?.builtinButtons ?? (o?.targets ? buttonsForTargets(o.targets) : BUILTIN_BUTTONS);
const storeOf = (o?: DiscussOptions): ButtonStore => o?.store ?? defaultStore();

/** The stored buttons that pass the schema, oldest first, then by name. */
export async function storedButtons(options?: DiscussOptions): Promise<DiscussionButton[]> {
  const schema = buttonChecker(options?.limits);
  const { data } = await storeOf(options).getList({});
  return data
    .filter((b) => schema.safeParse(b).success)
    .sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? '') || a.name.localeCompare(b.name));
}

/** The fixed buttons in the host's order, then the stored ones; `available` is false when a button's target is not offered. */
export async function listButtons(options?: DiscussOptions): Promise<ButtonEntry[]> {
  const targets = options?.targets ?? CORE_TARGETS;
  const entry = (button: DiscussionButton, builtin: boolean): ButtonEntry => ({
    button,
    builtin,
    available: !!findTarget(button.target, targets),
  });
  return [
    ...builtinsOf(options).map((b) => entry(b, true)),
    ...(await storedButtons(options)).map((b) => entry(b, false)),
  ];
}

const guardBuiltin = (id: string, options?: DiscussOptions) => {
  if (builtinsOf(options).some((b) => b.id === id)) {
    throw new DiscussError('builtin-readonly', `The built-in button "${id}" cannot be changed.`, { id });
  }
};

const nameKey = (name: string) => name.toLowerCase();

async function assertNameFree(name: string, ownId: string | undefined, options?: DiscussOptions) {
  const taken = [...builtinsOf(options), ...(await storedButtons(options))].some(
    (b) => b.id !== ownId && nameKey(b.name) === nameKey(name),
  );
  if (taken) throw new DiscussError('name-taken', `A button named "${name}" already exists.`, { name });
}

const tidy = <T extends { name?: string }>(b: T): T => (b.name === undefined ? b : { ...b, name: stripInvisible(b.name).trim() });

/** Validates and stores a new button (new id and `createdAt`); returns the stored record. */
export async function createButton(input: NewButton, options?: DiscussOptions): Promise<DiscussionButton> {
  const limits = limitsOf(options);
  const button = buttonChecker(options?.limits).parse(
    tidy({ ...input, id: input.id ?? newId(), createdAt: new Date().toISOString() }),
  );
  guardBuiltin(button.id, options);
  await assertNameFree(button.name, undefined, options);
  if ((await storedButtons(options)).length >= limits.maxButtons) {
    throw new DiscussError('too-many-buttons', `At most ${limits.maxButtons} custom buttons.`, { max: limits.maxButtons });
  }
  return storeOf(options).create(button);
}

/** Merges `patch` into the stored button, validates the result, stores it. */
export async function updateButton(
  id: string,
  patch: Partial<NewButton>,
  options?: DiscussOptions,
): Promise<DiscussionButton> {
  guardBuiltin(id, options);
  const current = (await storedButtons(options)).find((b) => b.id === id);
  if (!current) throw new DiscussError('unknown-button', `No button "${id}".`, { id });
  const { id: _ignored, ...rest } = patch;
  const clean = tidy(rest);
  const merged = buttonChecker(options?.limits).parse({ ...current, ...clean });
  await assertNameFree(merged.name, id, options);
  return storeOf(options).update(id, clean);
}

/** Deletes a stored button. */
export async function deleteButton(id: string, options?: DiscussOptions): Promise<void> {
  guardBuiltin(id, options);
  return storeOf(options).delete(id);
}
