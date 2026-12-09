// Node, no DOM: print the Claude link for a page.  Usage: node examples/print-link.mjs <url> [title]
// Needs `npm run build` first. Proves the core runs without a browser.
import { prepare } from '../dist/index.js';

const [url, title] = process.argv.slice(2);
if (!url) {
  console.error('usage: node examples/print-link.mjs <url> [title]');
  process.exit(2);
}
const plan = await prepare({ page: { url, title } });
console.log(plan.delivery.url);
