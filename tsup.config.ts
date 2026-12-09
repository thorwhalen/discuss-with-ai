import { readFileSync } from 'node:fs';
import { defineConfig } from 'tsup';

const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
const define = { __VERSION__: JSON.stringify(version) };

// ESM entries with declarations (mirrors the exports map), plus one minified IIFE (global DiscussWithAI).
// Neither config cleans: they run in parallel, and dist/ is git-ignored.
export default defineConfig([
  {
    entry: {
      index: 'src/index.ts',
      'targets/index': 'src/targets/index.ts',
      'resolvers/index': 'src/resolvers/index.ts',
      'prompts/index': 'src/prompts/index.ts',
      'schemas/index': 'src/schemas/index.ts',
      'icon/index': 'src/icon/index.ts',
      'element/index': 'src/element/index.ts',
      auto: 'src/auto.ts',
    },
    format: ['esm'],
    dts: true,
    sourcemap: true,
    splitting: true,
    target: 'es2020',
    define,
  },
  {
    entry: { 'discuss-with-ai': 'src/global.ts' },
    format: ['iife'],
    globalName: 'DiscussWithAI',
    minify: true,
    target: 'es2020',
    dts: false,
    define,
    outExtension: () => ({ js: '.min.js' }),
  },
]);
