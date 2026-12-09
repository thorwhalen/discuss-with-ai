import { describe, expect, it } from 'vitest';
import { deliver } from '../src/deliver';
import { discuss } from '../src/discuss';
import { prepare } from '../src/prepare';
import { CLAUDE_TARGET, COPY_TARGET } from '../src/targets-core';
import type { DiscussionPlan, Target } from '../src/types';
import { fakeEnv } from './helpers';

const PAGE = { url: 'https://example.com/post', title: 'A post' };
const plan = (target: Target | string, extra = {}, opts = {}) =>
  prepare({ target, page: PAGE, ...extra }, opts);

describe('deliver', () => {
  it('opens a link', async () => {
    const env = fakeEnv();
    const p = await plan('claude');
    const r = await deliver(p, { env });
    expect(env.calls).toEqual(['open ' + (p.delivery as { url: string }).url]);
    expect(r).toMatchObject({ status: 'opened', message: 'Opened Claude AI with your prompt in the box. Review it and send.' });
    expect(r.plan).toBe(p);
  });
  it('copies before it opens, and both happen before the first await', async () => {
    const env = fakeEnv();
    const p = await plan({ ...COPY_TARGET, id: 'g', openUrl: 'https://g.test/' });
    const promise = deliver(p, { env });
    expect(env.calls).toEqual(['copy ' + p.prompt, 'open https://g.test/']); // already, before awaiting
    const r = await promise;
    expect(r.status).toBe('copied-and-opened');
    expect(r.message).toBe('Prompt copied. Paste it into Copy prompt.');
  });
  it('copy only', async () => {
    const env = fakeEnv();
    const r = await deliver(await plan('copy'), { env });
    expect(r).toMatchObject({ status: 'copied', message: 'Prompt copied.' });
    expect(env.calls).toHaveLength(1);
  });
  it('a command says so', async () => {
    const cmd: Target = {
      ...COPY_TARGET, id: 'cmd', kind: 'copy-command', template: 'claude {prompt}',
    };
    const r = await deliver(await plan(cmd), { env: fakeEnv() });
    expect(r).toMatchObject({ status: 'copied', message: 'Command copied. Paste it into a terminal.' });
  });
  it('copy-failed when the product was opened', async () => {
    const env = fakeEnv({ copyFails: true });
    const r = await deliver(await plan({ ...COPY_TARGET, id: 'g', openUrl: 'https://g.test/' }), { env });
    expect(r.status).toBe('opened');
    expect(r.fallback).toBe('copy-failed');
    expect((r.error as Error).message).toBe('denied');
    expect(r.message).toContain('could not be copied');
  });
  it('failed when the copy fails and nothing was opened', async () => {
    const r = await deliver(await plan('copy'), { env: fakeEnv({ copyFails: true }) });
    expect(r.status).toBe('failed');
    expect(r.message).toBe('That did not work. Copy the prompt instead.');
  });
  it('failed when open throws', async () => {
    const env = { ...fakeEnv(), open: () => { throw new Error('blocked'); } };
    expect((await deliver(await plan('claude'), { env })).status).toBe('failed');
  });
  it('shares, cancels on AbortError, fails otherwise', async () => {
    const share: Target = { ...COPY_TARGET, id: 'share', kind: 'share', arrival: 'unknown' };
    const mk = async (mode: true | 'abort' | 'fail') => {
      const env = fakeEnv({ share: mode });
      return deliver(await plan(share, {}, { env }), { env });
    };
    expect((await mk(true)).status).toBe('shared');
    expect((await mk('abort')).status).toBe('cancelled');
    expect((await mk('fail')).status).toBe('failed');
  });
  it('calls a function target synchronously with the payload', async () => {
    let seen: unknown;
    const send: Target['send'] = (payload) => void (seen = payload);
    const t: Target = { ...COPY_TARGET, id: 'mine', kind: 'function', arrival: 'unknown', send };
    const env = fakeEnv();
    const p = await plan(t, { model: 'm' });
    const promise = deliver(p, { env });
    expect(seen).toMatchObject({ prompt: p.prompt, options: { model: 'm' }, button: p.button });
    expect(await promise).toMatchObject({ status: 'sent', message: 'Sent to Copy prompt.' });
  });
  it('a throwing send is failed; a lost send is not-deliverable', async () => {
    const t: Target = { ...COPY_TARGET, id: 'mine', kind: 'function', arrival: 'unknown', send: () => { throw new Error('boom'); } };
    const p = await plan(t);
    expect((await deliver(p, { env: fakeEnv() })).status).toBe('failed');
    const lost: DiscussionPlan = JSON.parse(JSON.stringify(p));
    await expect(deliver(lost, { env: fakeEnv() })).rejects.toMatchObject({ code: 'not-deliverable' });
  });
  it('uses overridden messages', async () => {
    const r = await deliver(await plan('claude'), { env: fakeEnv(), messages: { opened: 'Ouvert {target}' } });
    expect(r.message).toBe('Ouvert Claude AI');
  });
});

describe('discuss', () => {
  it('delivers before its first await when nothing is asynchronous', async () => {
    const env = fakeEnv();
    const promise = discuss({ page: PAGE }, { env });
    expect(env.calls).toHaveLength(1);
    expect((await promise).status).toBe('opened');
  });
  it('rejects, never throws, on a bad request', async () => {
    const promise = discuss({ target: 'nope', page: PAGE }, { env: fakeEnv() });
    await expect(promise).rejects.toMatchObject({ code: 'unknown-target' });
  });
  it('waits for an async resolver', async () => {
    const env = fakeEnv();
    const r = await discuss({ page: PAGE }, { env, source: async (_e, b) => b });
    expect(r.status).toBe('opened');
    expect(env.calls).toHaveLength(1);
  });
  it('uses the claude target by default', async () => {
    expect((await discuss({ page: PAGE }, { env: fakeEnv() })).plan.target.id).toBe(CLAUDE_TARGET.id);
  });
});
