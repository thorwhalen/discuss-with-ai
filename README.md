# discuss-with-ai

A "Discuss with AI" button for any web page. One script tag; the reader picks Claude, ChatGPT, Gemini or Grok and lands in a new chat with a prompt about your page already typed. It never presses send.

```html
<script src="https://unpkg.com/discuss-with-ai" defer></script>
<discuss-with-ai></discuss-with-ai>
```

![The Discuss with AI panel open on a blog post](https://raw.githubusercontent.com/thorwhalen/discuss-with-ai/main/docs/img/desktop-light-open.png)

Zero runtime dependencies, MIT, ESM plus one IIFE (about 18 kB gzip for everything, the core alone under 8.5 kB). Pin a version in production: `https://unpkg.com/discuss-with-ai@0.1.0`.

## Install from npm

```bash
npm install discuss-with-ai
```

```ts
import 'discuss-with-ai/auto';   // defines <discuss-with-ai>, mounts [data-discuss-with-ai]
```

## Three variants

Same element, set with `variant`:

| Variant | What the reader sees | Clicks |
|---|---|---|
| `panel` (default) | one "Discuss with AI" button that opens a panel of buttons, with "Adjust" for each | two |
| `button` | one button that sends at once | one |
| `row` | one button per target, side by side like share buttons | one |

```html
<discuss-with-ai variant="row" targets="claude,chatgpt,gemini"></discuss-with-ai>
```

Other attributes: `label`, `icon-only`, `content="text"` (send the page text instead of the link), `prompt`, `custom="off"`, `storage-key`, `no-trigger` (open it from your own button with `el.show(anchor)`). Style it with `--dwa-*` custom properties and `::part()`. Readers can save their own named buttons (target, prompt, model, effort); they are kept in localStorage unless you pass a `store`. Runnable pages are in [examples/](examples/).

## Targets: what is verified

Each target record states how it was checked. The full generated table is [skills/discuss-with-ai/references/targets.md](skills/discuss-with-ai/references/targets.md).

| Target | Status (2026-12-09) | What arrives |
|---|---|---|
| Claude AI, Claude Code (web) | live-verified | prompt prefilled in a new chat |
| ChatGPT | live-verified | prefilled; may send at once if the reader is signed out (the plan warns) |
| Grok | live-verified | asks the reader to confirm |
| Gemini | live-verified | no prefill: the prompt is copied and Gemini is opened to paste |
| Claude Desktop, Code app, CLI, VS Code | documented, not live-checked | deep links from the vendor's docs |
| Claude Code command | documented | copies a `claude` command |
| Copy prompt, Share | documented | clipboard, system share sheet |

Model and effort are honoured only where a target really takes them: the copied Claude Code command honours both, the Claude mobile app reads the model. Everywhere else the button stores your wish and the panel says "not sent: choose it there yourself". A cloud AI cannot open `localhost`, `127.x`, `192.168.x`, `.local` or `file:` addresses: on such a page the plan warns and the panel suggests sending the page text instead. Nothing is ever auto-sent, and page text only enters a prompt inside delimiting tags.

## For AI agents

- Skill: [skills/discuss-with-ai/SKILL.md](skills/discuss-with-ai/SKILL.md) (ships in the npm package). It has one section per task: add the button, drive it headless, choose targets, change the source, store buttons elsewhere, add or re-check a target.
- JSON Schemas of the records: [schemas/](schemas/) (`discussion-button`, `target`, `prompt-template`; importable as `discuss-with-ai/schemas/<name>.schema.json`).
- Operations with JSON-able inputs and outputs: `prepare`, `deliver`, `discuss`, `listButtons`, `createButton`, `updateButton`, `deleteButton`.
- Runnable examples: [examples/](examples/); `node examples/print-link.mjs <url> [title]` prints the Claude link with no browser.
- Working on the repo itself: [AGENTS.md](AGENTS.md).

## Seams and the headless API

The core is two steps. `prepare` turns the page and a button into a plan (data: the final prompt, what will happen, what leaves the page, warnings). `deliver` carries the plan out. Nothing else decides anything.

```ts
import { prepare, deliver } from 'discuss-with-ai';
import { TARGETS } from 'discuss-with-ai/targets';

const plan = await prepare({ target: 'claude' }, { targets: TARGETS });
console.log(plan.prompt, plan.warnings);
await deliver(plan);              // call it inside the click
```

Five seams, each one option with a working default: `source` (what the AI reads; try `chainResolvers(githubRaw, markdownAlternate)` from `discuss-with-ai/resolvers`), `extract` (page text), `targets`, `store` (anything shaped like a zodal data provider, or `createDocumentStore` over one JSON document) and `env` (browser effects). Entries: `discuss-with-ai/targets`, `/resolvers`, `/prompts`, `/schemas`, `/icon`, `/element`, `/auto`.

Design and rationale: [docs/design.md](docs/design.md), [docs/research/](docs/research/). Develop: `npm run typecheck && npm test && npm run build && npm run size && npm run smoke`.

## License

MIT
