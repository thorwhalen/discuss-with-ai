import { describe, expect, it } from 'vitest';
import { copyButtons, createDocumentStore, withFallback } from '../src/index';
import type { ButtonStore, DiscussionButton } from '../src/types';

const mem = (initial: DiscussionButton[] = []): ButtonStore => {
  let v: unknown[] = [...initial];
  return createDocumentStore({ read: () => v, write: (x) => void (v = x) });
};
const b = (id: string): DiscussionButton => ({ id, name: id, target: 'claude', prompt: 'p' }) as DiscussionButton;
const failing = (status?: number): ButtonStore => {
  const err = () => Promise.reject(Object.assign(new Error('boom'), status ? { status } : {}));
  return { getList: err, create: err, update: err, delete: err };
};
const ids = async (s: ButtonStore) => (await s.getList({})).data.map((x) => x.id);

describe('withFallback', () => {
  it('uses the primary when it answers', async () => {
    const p = mem(), f = mem();
    const s = withFallback(p, f);
    await s.create(b('a'));
    expect(await s.active()).toBe('primary');
    expect(await ids(p)).toEqual(['a']);
    expect(await ids(f)).toEqual([]);
  });
  it.each([401, 404])('falls back on HTTP %i, once', async (status) => {
    const f = mem();
    let probes = 0;
    const p = { ...failing(status), getList: () => (probes++, Promise.reject(Object.assign(new Error('x'), { status }))) };
    const s = withFallback(p, f);
    await s.create(b('a'));
    expect(await s.active()).toBe('fallback');
    expect(await ids(s)).toEqual(['a']);
    expect(probes).toBe(1);
  });
  it.each([500, 403, undefined])('stays on the primary on a transient error (%s) and surfaces it', async (status) => {
    const f = mem();
    const s = withFallback(failing(status), f);
    await expect(s.getList({})).rejects.toThrow('boom');
    await expect(s.create(b('a'))).rejects.toThrow('boom');
    expect(await s.active()).toBe('primary');
    expect(await ids(f)).toEqual([]);
  });
  it('takes a custom predicate', async () => {
    const s = withFallback(failing(), mem(), { isUnavailable: () => true });
    expect(await s.active()).toBe('fallback');
  });
});

describe('copyButtons', () => {
  it('creates what the target lacks, keeping ids, and deletes nothing', async () => {
    const from = mem([b('a'), b('b')]), to = mem([b('b'), b('z')]);
    const r = await copyButtons(from, to);
    expect(r).toEqual({ copied: ['a', 'b'], failed: [] });
    expect((await ids(to)).sort()).toEqual(['a', 'b', 'z']);
    expect(await ids(from)).toEqual(['a', 'b']);
  });
  it('skips skipIds', async () => {
    const to = mem();
    expect((await copyButtons(mem([b('a'), b('b')]), to, { skipIds: ['a'] })).copied).toEqual(['b']);
    expect(await ids(to)).toEqual(['b']);
  });
  it.each([[412], [409]])('counts a create refused with %i as done', async (status) => {
    const to = mem();
    to.create = () => Promise.reject(Object.assign(new Error('exists'), { status }));
    expect(await copyButtons(mem([b('a')]), to)).toEqual({ copied: ['a'], failed: [] });
  });
  it('reports a failed create and goes on', async () => {
    const to = mem();
    const create = to.create.bind(to);
    to.create = (d) => (d.id === 'a' ? Promise.reject(new Error('down')) : create(d));
    const r = await copyButtons(mem([b('a'), b('b')]), to);
    expect(r.copied).toEqual(['b']);
    expect(r.failed.map((f) => f.id)).toEqual(['a']);
  });
});
