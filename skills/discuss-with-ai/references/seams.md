# Seams

Each seam is one keyword argument (`DiscussOptions`, or the `options` property of the element) with a working default. The reasoning is in the repository's `docs/research/00-synthesis.md` ("What the build will use and why") and `docs/design.md`.

| Seam | Option | Default | Replace it when |
|---|---|---|---|
| 1. Source | `source` | `currentPage` (the page's own address) | the AI should read a Markdown twin, a raw file, or text your server renders |
| 2. Text | `extract` | `mainText` | the page needs Readability or Defuddle style extraction |
| 3. Targets | `targets` | `CORE_TARGETS` (Claude AI, Claude Code, Copy prompt); the element's `targets` attribute filters by id, resolved against all of `TARGETS`, and makes one fixed button per id | you add a function target or limit what is offered |
| 4. Store | `store` | `createLocalStorageStore()` | buttons should follow the user across apps, or live on a server |
| 5. Browser effects | `env` | the real `window` | tests, or a host that opens links itself |

Seam 4 helpers: `withFallback(primary, fallback, { isUnavailable? })` chooses by one probe of `primary.getList` (401/404 means unavailable; other errors stay on the primary and surface; `.active()` reports the choice), and `copyButtons(from, to, { skipIds? })` merges by id, never deleting, returning `{ copied, failed }`.

Also: `builtinButtons` (the fixed buttons and their prompt), `limits`, `messages`.

Not seams, on purpose: no `registerTarget()` (the registry is an array you pass), no auto-send target, no fetching by the package. Operations: `prepare`, `deliver`, `discuss`, `listButtons`, `createButton`, `updateButton`, `deleteButton`; each takes and returns JSON-able values except `deliver` (effect).
