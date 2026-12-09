---
name: discuss-with-ai
description: Use when adding a "Discuss with AI", "Ask AI" or "Open in Claude / ChatGPT" button to a web page or app with the discuss-with-ai package; when choosing which AI targets it offers; when the AI must read something other than the page's own address (a Markdown twin, a raw file, a private page); when writing its prompt; when storing its custom buttons somewhere other than localStorage; when adding or re-checking a target after a prefill link stopped working.
---

# discuss-with-ai

A button that opens Claude, ChatGPT, Gemini and others with a prompt about the current page. Zero runtime dependencies. Core: `prepare(request, options)` returns a **plan** (data: final prompt, what will happen, what leaves the page, warnings); `deliver(plan)` carries it out. Records have JSON Schemas in `schemas/*.json` (import path `discuss-with-ai/schemas/<name>.schema.json`). Target facts, with status and date: [references/targets.md](references/targets.md). Examples to copy: `examples/01` to `06` and `print-link.mjs` in the package repository.

Every section below starts with the sentence you would say.

## Add the button with one script tag

"Put a Discuss with AI button on this page."

```html
<script src="https://unpkg.com/discuss-with-ai" defer></script>
<discuss-with-ai></discuss-with-ai>
```

Attributes: `variant` (`panel` default, `button`, `row`), `targets` (comma-separated ids of the targets to offer, one fixed button each; default `claude,claude-code`), `label`, `icon-only`, `content` (`link` or `text`), `prompt`, `custom` (`off` hides stored buttons), `storage-key`. Pin a version in production: `https://unpkg.com/discuss-with-ai@0.1.0`.

## Add it with the element in a bundled app

"Use the element from npm."

```ts
import 'discuss-with-ai/auto';              // defines <discuss-with-ai>, mounts [data-discuss-with-ai]
// or, without side effects:
import { defineElement, mount } from 'discuss-with-ai/element';
defineElement(); mount(document.body, { targetIds: ['claude', 'chatgpt'] });
```

Options that are not attributes go in the `options` property (`el.options = {...}`): the five seams, `builtinButtons`, `limits`, `messages`, `labels`.

## Drive it from your own button (headless)

"I have my own buttons; call the package from them." No element is needed.

```ts
import { prepare, deliver } from 'discuss-with-ai';
import { TARGETS } from 'discuss-with-ai/targets';
button.onclick = async () => deliver(await prepare({ target: 'claude' }, { targets: TARGETS }));
```

`prepare` reads the page but changes nothing; `deliver` is the only step with an effect. `prepare({ page: { url, title, text } })` works in Node with no DOM (see `examples/print-link.mjs`). To show a plan first, render `plan.prompt`, `plan.leaves` and `plan.warnings`, then call `deliver(plan)` in the click.

## Choose targets

"Offer Claude and ChatGPT." Set `targets="claude,chatgpt"` (the ids filter the allowlist and make one fixed button each) or pass `targets` in options. Shipped ids: `claude`, `claude-code`, `copy`, `claude-desktop`, `claude-code-desktop`, `claude-code-terminal`, `claude-code-vscode`, `claude-code-command`, `chatgpt`, `grok`, `gemini`, `share`. Read `references/targets.md` before promising anything: only some are live-verified, and model and effort are honored only by the copied `claude` command (`claude-code-command`) and, for model, the Claude mobile app. The host's `targets` array (for the element, the listed ids) is the allowlist; a stored button naming a target not in it is listed as unavailable.

## Make the AI read a different source

"The AI should read the Markdown version, not the HTML page." Pass a source resolver, `(env, base) => PageSource` (sets `source`, a noun phrase or address):

```ts
import { chainResolvers } from 'discuss-with-ai';
import { githubRaw, markdownAlternate } from 'discuss-with-ai/resolvers';
const options = { source: chainResolvers(githubRaw, markdownAlternate) };
```

`markdownAlternate` follows `<link rel="alternate" type="text/markdown">`; `githubRaw` turns a GitHub blob URL into its raw URL. Mark a source `visibility: 'private'` to get the `private-source` warning when a target cannot read it.

## Send the page text instead of a link

"The page is private; send its text." Use `content: 'text'` (attribute `content="text"`, or the panel's switch). Text and selection enter the prompt only inside `<document>` and `<selection>` tags. It is never chosen automatically, because it sends more than a link does. Replace text extraction with the `extract` seam (a function `(document) => string`).

## Write or pick a prompt

"Use a different prompt." A template uses `{source}`, `{url}`, `{title}`, `{selection}`, `{text}`, `{lang}` plus resolver `vars`; one pass, `\{name}` is a literal. Ready-made ones and snippets are in `discuss-with-ai/prompts` (`PROMPTS`, `SNIPPETS`, `withSnippets(template, ['concise'])`); see [references/prompts.md](references/prompts.md).

## Keep custom buttons in another store

"Store the buttons on our server." Pass `store`: anything shaped like a zodal `DataProvider` (`getList`, `create`, `update`, `delete`), or wrap one JSON document: `createDocumentStore({ read, write })`. See `examples/05-other-store.html`. Corrupt stored text is never overwritten; `status().backend === 'memory'` means nothing is kept. To use a server store with a local fallback: `withFallback(server, local)` (falls back only on 401/404 from the probe; a network error or 5xx stays on the server and shows the panel's store notice; `await store.active()` says which). To bring local buttons up once: `copyButtons(local, server, { skipIds })` returns `{ copied, failed }`; record `copied` yourself and pass it back as `skipIds` so a partial failure retries the rest and a deletion on the server is not undone. It merges by id and never deletes. The seams are listed in [references/seams.md](references/seams.md).

## Add a function target

"Send the prompt to our own handler." A target record with `kind: 'function'` and a `send(payload, env)` function; it runs inside the click. See `examples/04-function-target.html`. Add it to the `targets` array.

## Add or correct a target record

"Claude changed its link." Records validate against `schemas/target.schema.json`. Keep `status` honest (`live-verified` only after a real check), set `verifiedOn` to today and add `refs`. No target may use `arrival: 'auto-send'`. The repository's dev skill `discuss-with-ai-dev` has the procedure.

## Read a plan's warnings

"Why did it say not sent?" `plan.warnings[].code` includes `param-not-sent` (model or effort the target ignores), `overflow-fallback` (the link was too long, so the prompt is copied and the product opened), `private-source`, and the target's own `caveat`. Show them; do not hide them.

## Re-check a target and update `verifiedOn`

"Re-check ChatGPT." Open the product in a signed-in browser with the generated link, without pressing send, note what arrives, then edit the record in `src/targets/index.ts`: `status`, `verifiedOn`, `refs`, `maxUrlLength`. Then `npm run build` regenerates `references/targets.md`.
