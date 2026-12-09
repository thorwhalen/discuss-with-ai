/** Test helpers: a recording fake `BrowserEnv`, and an in-memory `Storage`. */
import type { BrowserEnv } from '../src/types';

export interface FakeEnv extends BrowserEnv {
  calls: string[];
}

/** A fake env that records calls in order; `copyFails` and `shareError` make those effects reject. */
export function fakeEnv(opts: { copyFails?: boolean; share?: boolean | 'abort' | 'fail' } = {}): FakeEnv {
  const calls: string[] = [];
  const env: FakeEnv = {
    calls,
    open: (url) => void calls.push('open ' + url),
    copy: (text) => {
      calls.push('copy ' + text);
      return opts.copyFails ? Promise.reject(new Error('denied')) : Promise.resolve();
    },
  };
  if (opts.share) {
    env.share = (d) => {
      calls.push('share ' + d.text);
      if (opts.share === 'abort') return Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' }));
      if (opts.share === 'fail') return Promise.reject(new Error('nope'));
      return Promise.resolve();
    };
  }
  return env;
}

/** A minimal in-memory `Storage`. */
export function fakeStorage(initial: Record<string, string> = {}): Storage {
  const m = new Map(Object.entries(initial));
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}
