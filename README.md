# discuss-with-ai

For owners of blogs, documentation sites and course pages: add one script tag, and your readers take this exact page into their own AI in one click, instead of copy-pasting it. They pick Claude, ChatGPT, Gemini or Grok and land in a new chat with a prompt about your page already typed.

```html
<script src="https://unpkg.com/discuss-with-ai" defer></script>
<discuss-with-ai></discuss-with-ai>                                              <!-- two Claude buttons and a copy button -->
<discuss-with-ai targets="claude,chatgpt,gemini,grok"></discuss-with-ai>         <!-- your choice of targets -->
```

Agents: start at [skills/discuss-with-ai/SKILL.md](skills/discuss-with-ai/SKILL.md) (ships in the package).

Zero dependencies, MIT, about 19 kB gzip. The button never sends; you press send. (Signed-out ChatGPT may submit on arrival; the panel warns.) Gemini has no prompt link, so it gets the prompt by paste: the button copies it, then opens Gemini.

![The Discuss with AI panel open on a blog post](https://raw.githubusercontent.com/thorwhalen/discuss-with-ai/main/docs/img/desktop-light-open.png)

## Install from npm

```bash
npm install discuss-with-ai
```

```ts
import 'discuss-with-ai/auto';   // defines <discuss-with-ai>, mounts [data-discuss-with-ai]
```

## For AI agents

- Skill: [skills/discuss-with-ai/SKILL.md](skills/discuss-with-ai/SKILL.md) (ships in the npm package). It has one section per task: add the button, drive it headless, choose targets, change the source, store buttons elsewhere, add or re-check a target.
- JSON Schemas of the records: [schemas/](schemas/) (`discussion-button`, `target`, `prompt-template`; importable as `discuss-with-ai/schemas/<name>.schema.json`).
- Operations with JSON-able inputs and outputs: `prepare`, `deliver`, `discuss`, `listButtons`, `createButton`, `updateButton`, `deleteButton`.
- Runnable examples: [examples/](https://github.com/thorwhalen/discuss-with-ai/tree/main/examples) in the repository; `node examples/print-link.mjs <url> [title]` prints the Claude link with no browser.
- Working on the repository itself: [AGENTS.md](AGENTS.md).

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

The `targets` attribute lists the targets to offer, by id; each gets one fixed button. Other attributes: `label`, `icon-only`, `content="text"` (send the page text instead of the link), `prompt`, `custom="off"`, `storage-key`, `no-trigger` (open it from your own button with `el.show(anchor)`).

Style it with `--dwa-*` custom properties and `::part()`: `--dwa-font`, `--dwa-fg`, `--dwa-bg`, `--dwa-border`, `--dwa-accent`, `--dwa-gap`, `--dwa-radius` (the panel's corners) and `--dwa-control-radius` (buttons, fields and notices inside it; default 8px). `options.notices` adds one-line notices at the top of the panel, e.g. to say a destination is not offered on this device. Readers can save their own named buttons (target, prompt, model, effort); they are kept in localStorage unless you pass a `store`. Runnable pages are in [examples/](https://github.com/thorwhalen/discuss-with-ai/tree/main/examples) in the repository.

## Targets: what is verified

Each target record states how it was checked. The full generated table is [skills/discuss-with-ai/references/targets.md](skills/discuss-with-ai/references/targets.md).

| Target | Status (2026-12-09) | What arrives | Model / effort |
|---|---|---|---|
| Claude (claude.ai, button "With Claude AI") | live-verified | prompt prefilled in a new chat | neither can be set from a link |
| Claude Code (web) | live-verified | prompt prefilled in a new session | model only in the Claude mobile app |
| ChatGPT | live-verified | prefilled; may send at once if the reader is signed out, in which case a warning is shown | model not verifiable; `temporary-chat` is honored |
| Grok | live-verified | asks the reader to confirm | neither |
| Gemini | live-verified | no prefill: the prompt is copied and Gemini is opened to paste | neither |
| Claude Desktop, Code app, CLI, VS Code | documented, not live-checked | deep links from the vendor's docs | the CLI link takes a working directory and repo, not a model |
| Claude Code command | documented | copies a `claude` command | model and effort, both |
| Copy prompt, Share | documented | clipboard, system share sheet | not applicable |

Model and effort are sent only where a target really takes them. Everywhere else the button stores the reader's wish and the panel says "not sent: choose it there yourself".

A cloud AI cannot open `localhost`, `127.x`, `192.168.x`, `.local` or `file:` addresses. On such a page a warning is shown and the panel suggests sending the page text instead.

Page text only enters a prompt inside delimiting tags, and no target may send on its own behalf.

## How it differs from what exists (2026-12)

| | discuss-with-ai | ask-ai-widget | Mintlify-style "Open in ChatGPT / Claude" menus | hand-written prefill links |
|---|---|---|---|---|
| Works on any site | yes | yes | no, tied to that docs platform (and good there) | yes |
| Reader previews and edits the prompt in a panel before leaving | yes | no (its playground shows the prompt to the site owner) | not documented | no |
| Claude Code targets, model and effort, saved buttons, a storage seam | yes | none of these | not applicable | by hand |
| Targets kept as dated, checked data | yes, with a status per target | no tiers | kept by the platform | you track the changes |
| Warns on private or local pages | yes | not documented | not documented | no |

Based on the 2026-12-09 reads of each project's documentation, kept in [docs/research/](https://github.com/thorwhalen/discuss-with-ai/tree/main/docs/research) in the repository. `ask-ai-widget` is MIT, small and worth a look if you only need a row of buttons.

## Seams and the headless API

The core is two steps. `prepare` turns the page and a button into a plan (data: the final prompt, what will happen, what leaves the page, warnings). `deliver` carries the plan out. Nothing else decides anything.

```ts
import { prepare, deliver } from 'discuss-with-ai';
import { TARGETS } from 'discuss-with-ai/targets';

const plan = await prepare({ target: 'claude' }, { targets: TARGETS });
console.log(plan.prompt, plan.warnings);
await deliver(plan);              // call it inside the click
```

One-tap: skip the panel when there is one destination. With a single target there is nothing to choose, so call the headless `discuss()` from your own button; it prepares and delivers in one step, and must run inside the click so the browser allows the new tab:

```ts
import { discuss } from 'discuss-with-ai';
import { TARGETS } from 'discuss-with-ai/targets';

button.onclick = () => discuss({ target: 'claude' }, { targets: TARGETS });
```

Five seams, each one option with a working default: `source` (what the AI reads; try `chainResolvers(githubRaw, markdownAlternate)` from `discuss-with-ai/resolvers`), `extract` (page text), `targets`, `store` (anything shaped like a zodal data provider, or `createDocumentStore` over one JSON document) and `env` (browser effects). Entries: `discuss-with-ai/targets`, `/resolvers`, `/prompts`, `/schemas`, `/icon`, `/element`, `/auto`.

Build: ESM entries with types, plus one IIFE file (`dist/discuss-with-ai.min.js`, about 18.9 kB gzip for everything). The core alone is under 8.5 kB gzip and the element's own code under 9 kB. Pin a version in production: `https://unpkg.com/discuss-with-ai@0.1.0`.

Design and rationale: [docs/design.md](https://github.com/thorwhalen/discuss-with-ai/blob/main/docs/design.md) and [docs/research/](https://github.com/thorwhalen/discuss-with-ai/tree/main/docs/research) in the repository. Develop: `npm run typecheck && npm test && npm run build && npm run size && npm run smoke`.

## Store

Custom buttons live in a `ButtonStore` (`store` option; default: localStorage). Two headless helpers serve hosts that keep them on a server:

```js
import { withFallback, copyButtons, createLocalStorageStore } from 'discuss-with-ai';
const local = createLocalStorageStore();
const store = withFallback(serverStore, local);        // probes serverStore.getList once
await store.active();                                   // 'primary' | 'fallback'
const { copied, failed } = await copyButtons(local, serverStore, { skipIds: alreadyCopied });
```

`withFallback` falls back only when the primary says it is unavailable (by default an error whose `status` is 401 or 404, as `enlace-store` errors have; pass `isUnavailable` to change that). A network error, a 5xx or a CSRF refusal stays on the primary and reaches the panel's store notice, call by call (the probe is made once). `copyButtons` merges by id: it creates in the target each button whose id it lacks, counts a create refused as a duplicate (412, 409) as done, never updates or deletes, and returns the ids it settled and the ones that failed, so a host can record the first and retry the rest. The host owns the record of copied ids, and passes it back as `skipIds`, so a button deleted from the target is not brought back.

## License

MIT. Not affiliated with or endorsed by Anthropic, OpenAI, Google or xAI; product names are their owners' trademarks.
