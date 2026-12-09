// Part of `npm run smoke`: runs examples/print-link.mjs and fails unless it prints the golden link.
import { execFileSync } from 'node:child_process';

const GOLDEN =
  'https://claude.ai/new?q=Read%20https%3A%2F%2Fexample.com%2Fpost.%20Then%20reply%20with%20one%20short%20sentence%20saying%20you%20are%20ready%20to%20discuss%20it%2C%20and%20wait%20for%20my%20question.%20Do%20not%20summarise%20it%20yet.%20If%20you%20cannot%20open%20it%2C%20say%20so%20and%20ask%20me%20to%20paste%20the%20text.';

const out = execFileSync(process.execPath, ['examples/print-link.mjs', 'https://example.com/post', 'A post'], {
  encoding: 'utf8',
}).trim();
if (out !== GOLDEN) {
  console.error(`smoke-node: unexpected link\n  got:    ${out}\n  wanted: ${GOLDEN}`);
  process.exit(1);
}
console.log('smoke-node: ok');
