/** The core imports in Node with no DOM, and its built file imports nothing. */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

describe('core import', () => {
  it('imports in Node without window or document', async () => {
    expect(typeof (globalThis as { window?: unknown }).window).toBe('undefined');
    expect(typeof (globalThis as { document?: unknown }).document).toBe('undefined');
    const core = await import('../src/index');
    for (const name of ['prepare', 'deliver', 'discuss', 'createDiscussWithAI', 'listButtons', 'DiscussError', 'CORE_TARGETS']) {
      expect(core).toHaveProperty(name);
    }
  });
  it('prepare works in Node with no DOM', async () => {
    const { prepare } = await import('../src/index');
    const plan = await prepare({ page: { url: 'https://example.com/post', title: 'A post' } });
    expect(plan.delivery).toMatchObject({ kind: 'open' });
  });
  it.skipIf(!existsSync('dist/index.js'))('the built core imports only its own chunks, nothing external', () => {
    const seen = new Set<string>();
    const walk = (file: string) => {
      if (seen.has(file)) return;
      seen.add(file);
      const code = readFileSync(`dist/${file}`, 'utf8');
      for (const m of code.matchAll(/(?:^|[\s;}])(?:import|export)\b[^"']*?from\s*["']([^"']+)["']/g)) {
        expect(m[1], `specifier in ${file}`).toMatch(/^\.\/[\w.-]+\.js$/);
        walk(m[1]!.slice(2));
      }
      expect(code).not.toMatch(/\bimport\s*\(/);
    };
    walk('index.js');
  });
  it.skipIf(!existsSync('dist/discuss-with-ai.min.js'))('the IIFE global has exactly the exports of all entries together', async () => {
    const entries = ['index', 'targets/index', 'resolvers/index', 'prompts/index', 'schemas/index', 'icon/index', 'element/index', 'auto'];
    const union = new Set<string>();
    for (const e of entries) {
      const mod = await import(/* @vite-ignore */ pathToFileURL(resolve(`dist/${e}.js`)).href);
      for (const k of Object.keys(mod)) union.add(k);
    }
    const global = runInNewContext(readFileSync('dist/discuss-with-ai.min.js', 'utf8') + ';DiscussWithAI') as Record<string, unknown>;
    const keys = new Set(Object.keys(global));
    keys.delete('VERSION');
    expect([...keys].sort()).toEqual([...union].sort());
    expect(typeof global.VERSION).toBe('string');
  });
});
