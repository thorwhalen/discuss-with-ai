---
name: discuss-with-ai-dev
description: Use when working on the discuss-with-ai repository itself, to add or re-check a target record (evidence and verifiedOn), run the live checks, keep the size budget, or run the smoke test. Triggers on "add a target", "the prefill link stopped working", "re-verify", "size budget", "npm run smoke".
---

# discuss-with-ai-dev

Read `docs/design.md` (binding) and `AGENTS.md` first. Hard rules: no runtime dependency in the core, no auto-send, page text only inside delimiting tags, nothing private in this public repo (no private hosts, apps or paths in code, issues or commits).

## Add or change a target

1. Edit `src/targets/index.ts` (core ones are in `src/targets-core.ts`). A record needs `id`, `label` (at most 19 characters), `kind`, `arrival`, `status`, `verifiedOn`; `template` with exactly one `{prompt}` for `prefill-url` and `copy-command`.
2. `status` is `live-verified` only if you saw the prompt arrive in the product yourself; otherwise `documented` (an official doc says so, put it in `refs`) or `community`. `test/schemas.test.ts` pins the list of live-verified ids; change it only with evidence.
3. State what each param really does: `honoured: yes | app-only | no | unverified`. Model and effort: do not claim `yes` for a web link.
4. Set `verifiedOn` (today), `refs` (public URLs only), `caveat` if behaviour depends on sign-in.
5. `npm run build` regenerates `schemas/*.json` and `skills/discuss-with-ai/references/targets.md`. Commit both.

## Live check (no send)

In a signed-in browser, open the generated link from `node examples/print-link.mjs <url>` (or the `href` in `examples/01-script-tag.html`), once for a public page and once for an unreachable one, including a URL with no file extension. Do not press send. Record what arrived. To find the longest accepted link, grow the prompt until it stops arriving and write that to `maxUrlLength`. Past results: `docs/research/05-live-prefill-check.md`.

## Size budget

`npm run size` (after `npm run build`) enforces gzip ceilings on minified code: core 8.5 kB (no external imports), element code 9 kB, full IIFE 20 kB. Budgets are at the top of `scripts/size-budget.mjs`; raise one only on purpose, in its own commit.

## Smoke test

`npm run smoke` builds, runs `examples/print-link.mjs` against the golden link, then Playwright (Chromium and WebKit) on `examples/01-script-tag.html`. Requests to claude.ai are fulfilled locally; never hit real AI sites from tests. Install browsers once with `npx playwright install chromium webkit`. Note: Playwright's WebKit does not report `noopener` tabs, so the test checks the anchor there.

Before committing: `npm run typecheck && npm test && npm run build && npm run size && npm run smoke`.
