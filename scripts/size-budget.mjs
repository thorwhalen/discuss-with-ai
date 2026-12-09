// Size budgets, measured on the built files (run after `npm run build`).
// Each entry is followed through the local chunks it imports, so "core" is dist/index.js plus
// every chunk it pulls in. Sizes are gzip bytes of the concatenated files after minifying them
// (the ESM output is not minified; what a bundler ships is). Raise a ceiling only
// on purpose, in its own commit.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { transformSync } from 'esbuild';

export const BUDGETS = {
  core: 8_000,
  element: 9_000,
  iife: 20_000,
};

const IMPORT = /(?:from|import)\s*["'](\.{1,2}\/[^"']+)["']/g;
const EXTERNAL = /(?:from|import)\s*["']([^."'/][^"']*|node:[^"']+)["']/g;

/** The set of files reachable from `entry` through relative imports. */
function closure(entry, seen = new Set()) {
  const file = resolve(entry);
  if (seen.has(file)) return seen;
  seen.add(file);
  const src = readFileSync(file, 'utf8');
  for (const m of src.matchAll(IMPORT)) closure(resolve(dirname(file), m[1]), seen);
  return seen;
}

const minify = (f) => transformSync(readFileSync(f, 'utf8'), { minify: true, format: 'esm', target: 'es2020' }).code;
const gz = (files) => gzipSync([...files].sort().map(minify).join('\n'), { level: 9 }).length;

const core = closure('dist/index.js');
const elementAll = closure('dist/element/index.js');
// The element's own code: what it pulls in beyond the core and the data entries it merely uses.
const shared = new Set([...core, ...closure('dist/targets/index.js'), ...closure('dist/icon/index.js')]);
const elementOwn = new Set([...elementAll].filter((f) => !shared.has(f)));
const iife = new Set([resolve('dist/discuss-with-ai.min.js')]);

const external = [...core].flatMap((f) => [...readFileSync(f, 'utf8').matchAll(EXTERNAL)].map((m) => m[1]));

const rows = [
  ['core', gz(core), BUDGETS.core, `${core.size} files`],
  ['element (own code; core, targets, icon excluded)', gz(elementOwn), BUDGETS.element, `${elementOwn.size} files`],
  ['full IIFE', gz(iife), BUDGETS.iife, 'dist/discuss-with-ai.min.js'],
];

let failed = false;
for (const [name, size, budget, note] of rows) {
  const ok = size <= budget;
  failed ||= !ok;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${size} B gzip (ceiling ${budget}; ${note})`);
}
if (external.length) {
  failed = true;
  console.log(`FAIL core imports from outside the package: ${[...new Set(external)].join(', ')}`);
}
process.exit(failed ? 1 : 0);
