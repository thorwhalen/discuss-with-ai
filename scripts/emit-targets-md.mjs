// Writes skills/discuss-with-ai/references/targets.md from the built TARGETS (run after tsup).
import { mkdirSync, writeFileSync } from 'node:fs';
import { TARGETS } from '../dist/targets/index.js';

const cell = (v) => (v === undefined || v === '' ? '' : String(v).replace(/\|/g, '\\|'));
const params = (t) =>
  Object.entries(t.params ?? {})
    .map(([k, p]) => `${k}: ${p.honoured}${p.name ? ` (\`${p.name}\`)` : ''}`)
    .join('; ');
const rows = TARGETS.map((t) =>
  [`\`${t.id}\``, t.label, t.kind, t.template ? `\`${t.template}\`` : t.openUrl ? `open \`${t.openUrl}\`` : '', t.arrival, params(t), t.status, t.verifiedOn, (t.refs ?? []).join(' ')]
    .map(cell)
    .join(' | '),
);
const out = [
  '# Targets',
  '',
  'Generated from the target records by `scripts/emit-targets-md.mjs`. Do not edit by hand.',
  '',
  '| id | label | kind | template / open | arrival | params | status | verified on | refs |',
  '|---|---|---|---|---|---|---|---|---|',
  ...rows.map((r) => `| ${r} |`),
  '',
  ...TARGETS.filter((t) => t.caveat).map((t) => `- \`${t.id}\`: ${t.caveat}`),
  '',
].join('\n');
mkdirSync('skills/discuss-with-ai/references', { recursive: true });
writeFileSync('skills/discuss-with-ai/references/targets.md', out);
console.log(`emitted targets.md (${TARGETS.length} targets)`);
