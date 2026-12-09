/** The core imports in Node with no DOM, and its built file imports nothing. */
import { existsSync, readFileSync } from 'node:fs';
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
});
