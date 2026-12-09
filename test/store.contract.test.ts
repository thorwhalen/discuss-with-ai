/**
 * One suite, four stores: the core's CRUD must behave the same on the localStorage default,
 * a document store over a fake document, zodal's in-memory provider and zodal's localStorage provider.
 */
import { createInMemoryProvider } from '@zodal/store';
import { createLocalStorageProvider } from '@zodal/store-localstorage';
import { beforeEach, describe, expect, it } from 'vitest';
import { createButton, deleteButton, listButtons, updateButton } from '../src/buttons';
import { createDocumentStore, createLocalStorageStore, localStorageDocument } from '../src/store';
import type { ButtonStore, DiscussionButton, JsonDocument } from '../src/types';
import { fakeStorage } from './helpers';

const input = { name: 'Summarize', target: 'claude', prompt: 'p' };

const stores: Record<string, () => ButtonStore> = {
  'createLocalStorageStore': () => createLocalStorageStore({ storage: fakeStorage() }),
  'createDocumentStore (fake document)': () => {
    let value: unknown[] | undefined;
    const doc: JsonDocument<unknown[]> = {
      read: async () => (value ? structuredClone(value) : undefined),
      write: async (v) => void (value = structuredClone(v)),
    };
    return createDocumentStore(doc);
  },
  'zodal createInMemoryProvider': () => createInMemoryProvider<DiscussionButton>([]),
  'zodal createLocalStorageProvider': () => {
    (globalThis as { localStorage?: Storage }).localStorage = fakeStorage();
    return createLocalStorageProvider<DiscussionButton>({ storageKey: 'k' });
  },
};

// @zodal/store-localstorage 0.2.0 does not reject a duplicate id on create; the core never relies on it.
const KNOWN_LAX = ['zodal createLocalStorageProvider'];

describe.each(Object.entries(stores))('store contract: %s', (name, make) => {
  let store: ButtonStore;
  beforeEach(() => void (store = make()));

  it('starts empty', async () => {
    expect(await store.getList({})).toEqual({ data: [], total: 0 });
  });
  it('create, list, update, delete through the core', async () => {
    const options = { store };
    const a = await createButton(input, options);
    const b = await createButton({ ...input, name: 'Other', model: 'opus' }, options);
    expect((await listButtons(options)).slice(2).map((e) => e.button.id).sort()).toEqual([a.id, b.id].sort());
    const u = await updateButton(a.id, { prompt: 'q' }, options);
    expect(u).toMatchObject({ id: a.id, name: 'Summarize', prompt: 'q' });
    await deleteButton(b.id, options);
    expect((await store.getList({})).data.map((x) => x.id)).toEqual([a.id]);
  });
  it('create assigns an id when there is none and rejects a duplicate id', async () => {
    const made = await store.create({ name: 'N', target: 'claude', prompt: 'p' });
    expect(made.id).toBeTruthy();
    if (!KNOWN_LAX.includes(name)) {
      await expect(store.create({ id: made.id, name: 'M', target: 'claude', prompt: 'p' })).rejects.toBeInstanceOf(Error);
    }
  });
  it('update and delete reject a missing id', async () => {
    await expect(store.update('ghost', { name: 'x' })).rejects.toBeInstanceOf(Error);
    await expect(store.delete('ghost')).rejects.toBeInstanceOf(Error);
  });
  it('update shallow-merges', async () => {
    const made = await store.create({ name: 'N', target: 'claude', prompt: 'p', model: 'm' });
    expect(await store.update(made.id, { prompt: 'q' })).toMatchObject({ name: 'N', prompt: 'q', model: 'm' });
  });
});

describe('createLocalStorageStore specifics', () => {
  it('keeps one JSON array under discuss-with-ai.buttons (the zodal format)', async () => {
    const storage = fakeStorage();
    const store = createLocalStorageStore({ storage });
    const b = await createButton(input, { store });
    expect(JSON.parse(storage.getItem('discuss-with-ai.buttons')!)).toEqual([b]);
    expect(storage.getItem('discuss-with-ai.buttons.probe')).toBeNull();
    expect(store.status!()).toEqual({ backend: 'localStorage' });
  });
  it('reads what a zodal localStorage provider wrote on the same key', async () => {
    const storage = fakeStorage();
    (globalThis as { localStorage?: Storage }).localStorage = storage;
    const zodal = createLocalStorageProvider<DiscussionButton>({ storageKey: 'discuss-with-ai.buttons' });
    const made = await zodal.create({ name: 'Z', target: 'claude', prompt: 'p' });
    const ours = createLocalStorageStore({ storage });
    expect((await ours.getList({})).data).toEqual([made]);
  });
  it('falls back to memory when localStorage refuses writes, and says so', async () => {
    const refusing = { ...fakeStorage(), setItem: () => { throw new Error('quota'); } } as Storage;
    const store = createLocalStorageStore({ storage: refusing });
    expect(store.status!()).toEqual({ backend: 'memory' });
    await createButton(input, { store });
    expect((await listButtons({ store })).slice(2)).toHaveLength(1);
  });
  it('falls back to memory when localStorage does not exist', () => {
    const saved = (globalThis as { localStorage?: Storage }).localStorage;
    delete (globalThis as { localStorage?: Storage }).localStorage;
    try {
      expect(createLocalStorageStore().status!().backend).toBe('memory');
    } finally {
      (globalThis as { localStorage?: Storage }).localStorage = saved;
    }
  });
  it('uses a custom key', async () => {
    const storage = fakeStorage();
    await createButton(input, { store: createLocalStorageStore({ storage, key: 'mine' }) });
    expect(storage.getItem('mine')).toContain('Summarize');
  });
});

describe('corrupt stored text is never overwritten', () => {
  it.each([['not json {', 'not json'], ['{"a":1}', 'object'], ['"str"', 'string'], ['null', 'null']])(
    'localStorage text %s',
    async (text) => {
      const storage = fakeStorage({ 'discuss-with-ai.buttons': text });
      const store = createLocalStorageStore({ storage });
      await expect(store.getList({})).rejects.toMatchObject({ code: 'store-corrupt' });
      await expect(createButton(input, { store })).rejects.toMatchObject({ code: 'store-corrupt' });
      await expect(store.update('x', { name: 'y' })).rejects.toMatchObject({ code: 'store-corrupt' });
      await expect(store.delete('x')).rejects.toMatchObject({ code: 'store-corrupt' });
      expect(storage.getItem('discuss-with-ai.buttons')).toBe(text);
    },
  );
  it('a document store over a non-array value', async () => {
    const writes: unknown[] = [];
    const store = createDocumentStore({ read: () => ({ not: 'array' }) as never, write: (v) => void writes.push(v) });
    await expect(store.getList({})).rejects.toMatchObject({ code: 'store-corrupt' });
    await expect(store.create({ name: 'x' })).rejects.toMatchObject({ code: 'store-corrupt' });
    expect(writes).toEqual([]);
  });
});

describe('createDocumentStore', () => {
  it('reports its backend, default custom', () => {
    expect(createDocumentStore({ read: () => [], write: () => {} }).status!()).toEqual({ backend: 'custom' });
    expect(createDocumentStore({ read: () => [], write: () => {}, backend: 'server' }).status!()).toEqual({ backend: 'server' });
  });
  it('works over a localStorageDocument', async () => {
    const storage = fakeStorage();
    const store = createDocumentStore(localStorageDocument({ storage, key: 'k' }));
    await store.create({ id: 'a', name: 'A' });
    expect(storage.getItem('k')).toBe('[{"id":"a","name":"A"}]');
  });
});
