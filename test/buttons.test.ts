import { describe, expect, it } from 'vitest';
import { createButton, deleteButton, listButtons, updateButton } from '../src/buttons';
import { createDiscussWithAI } from '../src/discuss';
import { createLocalStorageStore } from '../src/store';
import { buttonChecker } from '../src/schema';
import type { DiscussOptions } from '../src/types';
import { fakeStorage } from './helpers';

const fresh = () => {
  const storage = fakeStorage();
  const options: DiscussOptions = { store: createLocalStorageStore({ storage }) };
  return { storage, options };
};
const input = { name: 'Summarize', target: 'claude', prompt: 'Summarize {source}' };
const rejects = (p: Promise<unknown>, code: string) => expect(p).rejects.toMatchObject({ code });

describe('listButtons', () => {
  it('lists the built-in buttons first, available', async () => {
    const list = await listButtons(fresh().options);
    expect(list.map((e) => [e.button.id, e.builtin, e.available])).toEqual([
      ['claude', true, true],
      ['claude-code', true, true],
    ]);
  });
  it('lists stored buttons by createdAt, then name; unavailable when the target is missing', async () => {
    const { options } = fresh();
    await options.store!.create({ id: 'b', name: 'B', target: 'nowhere', prompt: 'p', createdAt: '2026-01-02T00:00:00.000Z' });
    await options.store!.create({ id: 'c', name: 'C', target: 'claude', prompt: 'p', createdAt: '2026-01-01T00:00:00.000Z' });
    await options.store!.create({ id: 'a', name: 'A', target: 'claude', prompt: 'p', createdAt: '2026-01-02T00:00:00.000Z' });
    const list = (await listButtons(options)).slice(2);
    expect(list.map((e) => [e.button.id, e.available])).toEqual([['c', true], ['a', true], ['b', false]]);
  });
  it('skips invalid stored records and never deletes or rewrites them', async () => {
    const { storage, options } = fresh();
    const raw = JSON.stringify([{ id: 'bad', name: '' }, 'junk', { id: 'ok', name: 'Ok', target: 'claude', prompt: 'p' }]);
    storage.setItem('discuss-with-ai.buttons', raw);
    expect((await listButtons(options)).map((e) => e.button.id)).toEqual(['claude', 'claude-code', 'ok']);
    expect(storage.getItem('discuss-with-ai.buttons')).toBe(raw);
    await updateButton('ok', { name: 'Renamed' }, options);
    const stored = JSON.parse(storage.getItem('discuss-with-ai.buttons')!);
    expect(stored[0]).toEqual({ id: 'bad', name: '' });
    expect(stored[1]).toBe('junk');
    expect(stored[2].name).toBe('Renamed');
  });
  it('uses the host built-in buttons and targets', async () => {
    const options = { ...fresh().options, builtinButtons: [{ id: 'x', name: 'X', target: 'zzz', prompt: 'p' }] };
    expect((await listButtons(options)).map((e) => [e.button.id, e.available])).toEqual([['x', false]]);
  });
});

describe('createButton', () => {
  it('stores a button with a new id and createdAt', async () => {
    const { options } = fresh();
    const b = await createButton({ ...input, model: 'opus', effort: 'high' }, options);
    expect(b.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(new Date(b.createdAt!).toISOString()).toBe(b.createdAt);
    expect(b).toMatchObject({ ...input, model: 'opus', effort: 'high' });
    expect((await listButtons(options)).slice(-1)[0]!.button).toEqual(b);
  });
  it('trims the name and strips invisible characters', async () => {
    const b = await createButton({ ...input, name: '  Sum​marize ' }, fresh().options);
    expect(b.name).toBe('Summarize');
  });
  it('invalid-button carries the issues', async () => {
    const { options } = fresh();
    const err = await createButton({ ...input, name: 'x'.repeat(25) }, options).catch((e) => e);
    expect(err).toMatchObject({ code: 'invalid-button', details: [{ path: ['name'] }] });
    await rejects(createButton({ ...input, name: '   ' }, options), 'invalid-button');
    await rejects(createButton({ ...input, target: 'Bad Target' }, options), 'invalid-button');
    await rejects(createButton({ ...input, model: '-x' }, options), 'invalid-button');
    await rejects(createButton({ ...input, prompt: 'p'.repeat(2001) }, options), 'invalid-button');
  });
  it('name-taken, case-insensitively, also against built-in names', async () => {
    const { options } = fresh();
    await createButton(input, options);
    await rejects(createButton({ ...input, name: 'SUMMARIZE' }, options), 'name-taken');
    await rejects(createButton({ ...input, name: 'with claude ai' }, options), 'name-taken');
  });
  it('builtin-readonly for a built-in id', async () => {
    await rejects(createButton({ ...input, id: 'claude' }, fresh().options), 'builtin-readonly');
  });
  it('too-many-buttons at the twenty-first', async () => {
    const { options } = fresh();
    for (let i = 0; i < 20; i++) await createButton({ ...input, name: `B${i}` }, options);
    await rejects(createButton({ ...input, name: 'one more' }, options), 'too-many-buttons');
    await createButton({ ...input, name: 'one more' }, { ...options, limits: { maxButtons: 21 } });
  });
  it('honors limits for name length', async () => {
    await createButton({ ...input, name: 'x'.repeat(30) }, { ...fresh().options, limits: { maxNameLength: 40 } });
  });
});

describe('updateButton and deleteButton', () => {
  it('merges the patch and validates the result', async () => {
    const { options } = fresh();
    const b = await createButton({ ...input, effort: 'low' }, options);
    const u = await updateButton(b.id, { prompt: 'New {title}', model: 'sonnet' }, options);
    expect(u).toMatchObject({ id: b.id, name: 'Summarize', prompt: 'New {title}', model: 'sonnet', effort: 'low', createdAt: b.createdAt });
    await rejects(updateButton(b.id, { target: 'BAD' }, options), 'invalid-button');
  });
  it('keeps unknown extra fields (forward compatibility)', async () => {
    const { storage, options } = fresh();
    storage.setItem('discuss-with-ai.buttons', JSON.stringify([{ id: 'x', name: 'X', target: 'claude', prompt: 'p', future: { a: 1 } }]));
    await updateButton('x', { name: 'Y' }, options);
    expect(JSON.parse(storage.getItem('discuss-with-ai.buttons')!)[0].future).toEqual({ a: 1 });
  });
  it('renaming to its own name is fine; to another button name is name-taken', async () => {
    const { options } = fresh();
    const a = await createButton(input, options);
    await createButton({ ...input, name: 'Other' }, options);
    await updateButton(a.id, { name: 'summarize' }, options);
    await rejects(updateButton(a.id, { name: 'Other' }, options), 'name-taken');
  });
  it('refuses built-in ids and unknown ids', async () => {
    const { options } = fresh();
    await rejects(updateButton('claude', { name: 'x' }, options), 'builtin-readonly');
    await rejects(deleteButton('claude', options), 'builtin-readonly');
    await rejects(updateButton('ghost', { name: 'x' }, options), 'unknown-button');
  });
  it('deletes', async () => {
    const { options } = fresh();
    const b = await createButton(input, options);
    await deleteButton(b.id, options);
    expect(await listButtons(options)).toHaveLength(2);
  });
  it('passes errors from the host store through unchanged', async () => {
    const boom = new Error('server down');
    const store = { ...fresh().options.store!, delete: () => Promise.reject(boom) };
    await expect(deleteButton('x', { store })).rejects.toBe(boom);
  });
});

describe('createDiscussWithAI', () => {
  it('applies one set of options to the button operations', async () => {
    const api = createDiscussWithAI(fresh().options);
    const b = await api.createButton(input);
    expect((await api.listButtons()).map((e) => e.button.id)).toContain(b.id);
    await api.updateButton(b.id, { name: 'Renamed' });
    await api.deleteButton(b.id);
    expect(await api.listButtons()).toHaveLength(2);
  });
});

describe('buttonChecker', () => {
  const s = buttonChecker();
  it('exposes its JSON Schema', () => {
    expect(s.jsonSchema).toMatchObject({ title: 'DiscussionButton', required: ['id', 'name', 'target', 'prompt'] });
  });
  it('safeParse accepts a valid button with extra fields', () => {
    expect(s.safeParse({ id: 'a', name: 'A', target: 'claude', prompt: 'p', extra: 1 })).toMatchObject({ success: true });
  });
  it('safeParse reports missing, mistyped and non-object input', () => {
    expect(s.safeParse(null)).toMatchObject({ success: false });
    expect(s.safeParse([])).toMatchObject({ success: false });
    const r = s.safeParse({ id: 5, name: 'A' });
    expect(r.success).toBe(false);
    expect(!r.success && r.error.issues.map((i) => i.path[0])).toEqual(['target', 'prompt', 'id']);
  });
  it('counts length in code points and rejects control characters in names', () => {
    const ok = { id: 'a', target: 't', prompt: 'p' };
    expect(s.safeParse({ ...ok, name: '😀'.repeat(24) }).success).toBe(true);
    expect(s.safeParse({ ...ok, name: '😀'.repeat(25) }).success).toBe(false);
    expect(s.safeParse({ ...ok, name: 'a\nb' }).success).toBe(false);
  });
  it('parse throws invalid-button', () => {
    expect(() => s.parse({})).toThrow(expect.objectContaining({ code: 'invalid-button' }));
    expect(s.parse({ id: 'a', name: 'A', target: 't', prompt: 'p' })).toMatchObject({ id: 'a' });
  });
});
