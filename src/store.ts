// SPDX-License-Identifier: MIT
/**
 * Seam 4, the button store. `createDocumentStore` is the list logic over any single JSON
 * value (`read`, `write`); the localStorage default is built on it, with an in-memory
 * fallback that reports itself. Zodal's `DataProvider` fits `ButtonStore` with no adapter.
 *
 * Rules: stored text that is not a JSON array throws `store-corrupt` and is never
 * overwritten; entries this code does not understand are written back untouched.
 */
import { DEFAULT_STORAGE_KEY } from './defaults';
import { DiscussError } from './errors';
import type { ButtonStore, DiscussionButton, JsonDocument } from './types';

type Row = Record<string, unknown>;
interface StorageOptions {
  key?: string;
  storage?: Storage;
}

const corrupt = () => new DiscussError('store-corrupt', 'The stored buttons are not a JSON array.');

/** A new UUID (version 4) from `crypto.getRandomValues`, which, unlike `randomUUID`, also works where the page is not a secure context. */
export const newId = (): string =>
  '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
    ((+c ^ (crypto.getRandomValues(new Uint8Array(1))[0]! & (15 >> (+c / 4)))).toString(16)),
  );

/** The list logic of `ButtonStore` over any single JSON array: a prefs section, a server document, a localStorage key. */
export function createDocumentStore(doc: JsonDocument<unknown[]>): ButtonStore {
  const load = async (): Promise<unknown[]> => {
    const v = await doc.read();
    if (v == null) return [];
    if (!Array.isArray(v)) throw corrupt();
    return v;
  };
  const find = (list: unknown[], id: string) => list.findIndex((e) => (e as Row | null)?.id === id);
  const missing = (id: string) => new Error(`Item not found: ${id}`);
  return {
    async getList() {
      const data = (await load()) as DiscussionButton[];
      return { data, total: data.length };
    },
    async create(data) {
      const list = await load();
      const id = data.id ?? newId();
      if (find(list, id) >= 0) throw new Error(`Item already exists: ${id}`);
      const item = { ...data, id } as DiscussionButton;
      await doc.write([...list, item]);
      return item;
    },
    async update(id, data) {
      const list = await load();
      const i = find(list, id);
      if (i < 0) throw missing(id);
      const item = { ...(list[i] as Row), ...data, id } as unknown as DiscussionButton;
      await doc.write(list.map((e, j) => (j === i ? item : e)));
      return item;
    },
    async delete(id) {
      const list = await load();
      const i = find(list, id);
      if (i < 0) throw missing(id);
      await doc.write(list.filter((_, j) => j !== i));
    },
    status: () => ({ backend: doc.backend ?? 'custom' }),
  };
}

/** One JSON array under a localStorage key; in memory (backend `memory`) when localStorage is missing, blocked or refuses a probe write. */
export function localStorageDocument({ key = DEFAULT_STORAGE_KEY, storage }: StorageOptions = {}): JsonDocument<unknown[]> {
  let ls: Storage | null | undefined;
  let memory: unknown[] | undefined;
  const pick = (): Storage | null => {
    if (ls !== undefined) return ls;
    try {
      const s = storage ?? globalThis.localStorage;
      const probe = key + '.probe';
      s.setItem(probe, '1');
      s.removeItem(probe);
      return (ls = s);
    } catch {
      return (ls = null);
    }
  };
  return {
    get backend() {
      return pick() ? 'localStorage' : 'memory';
    },
    read() {
      const s = pick();
      if (!s) return memory;
      const text = s.getItem(key);
      if (text == null) return undefined;
      let v: unknown;
      try {
        v = JSON.parse(text);
      } catch {
        /* falls through to the throw */
      }
      if (Array.isArray(v)) return v;
      throw corrupt();
    },
    write(value) {
      const s = pick();
      if (s) s.setItem(key, JSON.stringify(value));
      else memory = value;
    },
  };
}

/** The default store: custom buttons as one JSON array in localStorage (key `discuss-with-ai.buttons`). */
export const createLocalStorageStore = (options?: StorageOptions): ButtonStore =>
  createDocumentStore(localStorageDocument(options));

const shared = new Map<string, ButtonStore>();
/** The store used when `options.store` is absent: one shared default per storage key, so the memory fallback keeps its list across calls. */
export const defaultStore = (key: string = DEFAULT_STORAGE_KEY): ButtonStore => {
  let s = shared.get(key);
  if (!s) shared.set(key, (s = createLocalStorageStore({ key })));
  return s;
};
