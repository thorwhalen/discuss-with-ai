# Research theme 3: share-button conventions, AI icon conventions, and existing "ask AI about this page" widgets

Date: 2026-12-09. Scope: input for a new open-source npm package that aims to be the standard "Discuss with AI" / "Share with AI" button for any web page (framework-free core; renderers for a single button, a two-click panel and per-target buttons). Public-safe: no private details.

## Summary

1. **The niche is no longer empty.** At least four small npm packages already do "open this page in ChatGPT/Claude/Perplexity with a prefilled prompt": `ask-ai-widget` (script tag + `<ask-ai>` custom element, 7 services, MIT, zero deps, 12.2 kB gzip), `@raptrx/askai` (18 verified destinations, URL-length caps, copy-first, tiered "verified/experimental/deprecated" links), `@emblemvault/ask-ai` and `@kanketsu/ai-share-btn` (headless). All are tiny (16 to 613 downloads in the week to 2026-12-07) [1][2][3][4][5]. The big adoption is in docs-platform "page action" menus (Mintlify, Vercel, GitBook, Fern, Docusaurus plugin with about 8,100 weekly downloads) [6][7][8][9][10]. Nobody has the "standard" slot yet; a differentiated, well-governed package can still take it.
2. **Familiar embed shape.** The incumbents of the share-button world (AddToAny, Shariff, sharer.js) all use "script tag plus declarative markup with `data-*` attributes" [11][12][13]; the new AI widgets use a custom element (`<ask-ai>`) [1]. Recommendation: offer both from one core: `<script src=... defer></script>` plus `<discuss-ai>` (custom element) and an auto-init on `[data-discuss-ai]` containers, plus `import { mount }` for npm users.
3. **Icon.** Sparkle is the most recognised "AI" cue (Google tested it with 2,000 participants in 8 countries and found a single sparkle enough to signal AI) but it is ambiguous on its own (NN/g: no participant linked it to AI; 73% read star-like shapes as "save/favourite") [14][15]. Best evidence-backed move: combine a speech bubble with a sparkle and always show a text label ("Discuss with AI"), because Google found a microphone plus sparkle read as AI better than the microphone alone, and NN/g and Red Hat both say pair with text [14][15][16]. All major open icon sets with these glyphs are permissively licensed (Lucide ISC, Tabler MIT, Phosphor MIT, Material Apache 2.0) [17][18][19][20].
4. **Biggest non-obvious risk: deep links are undocumented and perishable.** Per `@raptrx/askai`'s own audit, six of ten destinations in its earlier release were wrong (Gemini and Copilot have no prefill; ChatGPT `?q=` works via fallback; Perplexity path; Claude caps near 14,000 characters) [3]. URL prefill is also a prompt-injection surface: the January 2026 "Reprompt" attack abused Copilot's `?q=` parameter [21]. A standard package must treat the destination table as versioned data with tiers and a verified-on date, make copy-to-clipboard the safe fallback, and send the page URL (not the page body) by default.
5. **Gaps our package can fill** (section 3.9): a destination registry as separate data with provenance; a two-click consent panel (nobody in the AI-button space does this; Shariff-style privacy framing does not exist for AI buttons); Web Share API as a target; markdown-for-agents discovery (`.md` URL, `llms.txt`) as a first-class prompt ingredient; accessible, label-first icon; one core with three renderers.

Limits of this report: about 22 web searches and several direct fetches were run; none was refused. Some pages returned HTTP 403/404 (listed in section 6). Items I could not verify are labelled UNVERIFIED. Download numbers are one-week snapshots from the npm API and are estimates of popularity, not adoption.

## 1. Share-button conventions and libraries

### 1.1 Overview table

| Library | Embed style | Licence | Notes | Source |
|---|---|---|---|---|
| AddToAny | hosted `page.js` plus a `div.a2a_kit` with `data-a2a-url` / `data-a2a-title` / `data-a2a-media`; services as child `a` elements with class names | Hosted service (script licence UNVERIFIED) | Kit/Menu model; JS API; customisation per page | [11] |
| ShareThis, AddThis | hosted third-party script | UNVERIFIED | AddThis/ShareThis flagged by compliance vendors as needing opt-in consent in the EU; ShareThis tracking case study by Privacy International | [22][23] |
| Shariff (heise) | `<div class="shariff" data-services='[...]' data-backend-url=... data-theme=...>` plus one CSS and one JS file; or `new Shariff(el, opts)` | MIT | No connection to social networks until the visitor clicks; share counts via optional server backend; npm `shariff` 3.3.0, about 6,500 weekly downloads, last release 2023-09 | [12][24] |
| sharer.js | `data-sharer="twitter" data-title=... data-url=...` on any element | MIT | "No jQuery"; npm 0.5.4, about 6,700 weekly downloads | [13][25] |
| react-share | React components per network | MIT | v6.1.0 released 2026-10; about 744,000 weekly downloads (the volume leader) | [26] |
| Share-button web components | `@daviddarnes/share-button`, `@parsonic/share-button`, `browserux-share-button`, `@andreadev/share-button`, `share-menu` | not checked | wrap `navigator.share` with a fallback; `@parsonic` leaves the element undefined when the API is missing and shows fallback content | [27] |

Notes: `web-share-wc` and `@sharethis/sharethis-reactjs` returned "not found" in the npm registry; I could not confirm they exist under those names. I did not find a share-button component in Shoelace (npm `@shoelace-style/shoelace`, MIT) in the sources I read; this is UNVERIFIED either way.

### 1.2 Embed one-liners (what feels familiar)

- AddToAny: script from a CDN plus a container with `a2a_kit` classes; URL overrides by `data-a2a-url` on the kit element [11].
- Shariff: a `div` with a class name and `data-*` options, CSS in `<head>`, JS before `</body>`; same options also as camelCase constructor arguments [12].
- sharer.js: attribute-only, any element becomes a button [13].
- `ask-ai-widget`: `<script src="https://cdn.jsdelivr.net/npm/ask-ai-widget@0/dist/ask-ai.min.js"></script>` plus `<ask-ai label="Ask AI about this page"></ask-ai>`; it also ships an agent-ready prompt and `llms.txt` so a coding agent can integrate it [1].

Recommended shape for our package (a design proposal, not a sourced claim):

```html
<script src="https://cdn.jsdelivr.net/npm/<pkg>@1" defer></script>
<discuss-ai></discuss-ai>                       <!-- single button, defaults to current page -->
<discuss-ai mode="panel" targets="chatgpt,claude,perplexity"></discuss-ai>
<div data-discuss-ai data-targets="chatgpt,claude"></div>   <!-- AddToAny/Shariff style, no custom element needed -->
```

Reasons: custom elements are what the newest AI widgets use [1]; `data-*` auto-init is what AddToAny, Shariff and sharer.js trained developers to expect [11][12][13]; pinning an exact version in the snippet matters because `ask-ai-widget` itself warns that `@0` can break while pre-1.0 [1].

### 1.3 Web Share API pattern

- `navigator.share(data)` takes `url`, `text`, `title`, `files` (at least one known property); title "may be ignored by the target" [28].
- Requires a secure context (HTTPS) and transient activation (must run from a click handler) [28].
- Errors: `AbortError` for cancel or no targets; `NotAllowedError` for permissions policy or missing user activation [28].
- Not Baseline: "does not work in some of the most widely-used browsers" per MDN [28]. Always feature-detect (`navigator.share`, `navigator.canShare`) and fall back [28].
- Implication: include "Share via device..." as an optional target in the panel, but never rely on it. The Web Share API shares to apps (Messages, Mail), which is different from handing a prompt to an AI; an AI-assistant app on the device appearing in the share sheet is possible but not controllable by us (inference, UNVERIFIED).

### 1.4 Share icon conventions

- iOS: box with an upward arrow, first shown at iOS 7 (WWDC 2013); iOS 6 used a rightward arrow [29].
- Android: three connected dots (nodes), from Android 4.0; Android 3 and earlier used a Y-shaped arrow; ShareThis uses the same three-node design [29].
- Confusion is documented: the upward arrow is often read as "upload"; the three-node glyph is not always read as "share" without a label; a 2014 survey found Android's icon best known but favoured by only 21.3% [29][30].
- Implication: our button is not a "share" action in the social sense. It sends to an assistant, so do not reuse the share glyph for the main button; use it only for an optional native-share target, always labelled.

### 1.5 How developers pick targets

- Shariff: `data-services` JSON array, default `twitter, facebook, info` out of about 22 services [12].
- ask-ai-widget: `services="claude,chatgpt,perplexity"` attribute (comma list, display order), default all 7 [1].
- `@raptrx/askai`: `services` prop with `'default'`, `'all'` (verified tier only) or an explicit array [3].
- Mintlify: a `contextual.options` array in `docs.json` (`copy`, `view`, `chatgpt`, `claude`, `perplexity`, ... and custom objects) [6].
- Convention to adopt: an ordered list of target ids, a sensible short default, and a way to register custom targets.

### 1.6 Privacy and third-party script concerns

- Official/hosted share scripts "quietly siphon personal data" from all visitors, which is the motivation heise gives for Shariff [12][24]. AddToAny can be GDPR-compatible only if the script is held until consent is given, per a consent-management vendor (commercial source, weigh accordingly) [22]. A 2011-era Drupal report of a tracking pixel in AddToAny's self-hosted script exists (old, user-reported) [31].
- heise's earlier "2-Klick" design showed local graphic placeholders and only loaded the real third-party buttons after the first click; Shariff then removed third-party loading entirely (visitor's browser contacts the network only when they share) [24][32]. A German privacy blog says the two-click approach was contested among privacy experts and still required updating the privacy policy [32]. This is secondary, partly 2012 to 2016 material, not legal advice.
- For an AI button the natural privacy-friendly design is the Shariff property: a link (`<a href>`) that does nothing until clicked, no third-party script, no network call on page load. `ask-ai-widget` already claims "no backend, no API keys, no tracking, zero dependencies" and "no network calls" [1]. The "two-click panel" renderer is then a UX feature (choose target, preview prompt) rather than a privacy necessity, but it is useful because clicking sends page text or URL to a third party (see 3.8).

### 1.7 Bundle sizes and licences (measured or reported)

- `ask-ai-widget`: 12.16 kB gzip CDN build with 7 logos; 7.55 kB lite entry (self-reported) [1].
- `share-buttons` (yauhenipakala): unpacked size 25 kB; sharer.js unpacked 27 kB; Shariff unpacked 3.3 MB (includes bundled assets); `@daviddarnes/share-button` about 9 kB unpacked [25][27]. These are npm `unpackedSize` fields, not gzip runtime sizes.
- All share libraries examined with a stated licence are MIT [12][13][25][26]. All four AI-button npm packages are MIT [1][2][3][4].

## 2. AI icon conventions

### 2.1 The sparkle and its critics

- Google standardised the sparkle across products in 2023; by 2024 nearly 100 system icons included it, growing by up to 37% a quarter. Studies with 2,000 participants in 8 countries: users readily recognised a single sparkle as AI; a microphone with a sparkle communicated AI voice interaction better than a microphone alone; limitations: it does not say what AI does, and ubiquity may weaken it [14].
- NN/g (Kate Kaplan, 2024-09-20): quantitative study n=107; most common associations were save/favourite and visual effects/optimisation (about 16.8% each), only about 11% linked it to important/new information; 73% associated a plain star with save/favourite; it is "the de facto symbol for everything AI" yet no participant connected it to AI. Recommendation: use sparkles for AI features for now, and add text labels and tooltips [15].
- Two numbers are in tension, and both are real: Google says users recognise it as AI, NN/g says unprompted participants did not. The reconciliation (my inference) is context: inside an AI-adjacent label, the sparkle confirms; alone, it is ambiguous.
- Further critical commentary exists (for example "Nobody asked for the sparkle button" on uxdesign.cc) but the page returned HTTP 403 and I could not read it [33].

### 2.2 What named products use

| Product | Icon | Verified? | Source |
|---|---|---|---|
| Google (Gemini, system icons) | four-pointed sparkle; Gemini's mark recoloured with blue/red/yellow/green points | yes (Google research page; recolour from press) | [14][34] |
| Apple Intelligence | circular shape of seven loops | yes | [35] |
| Microsoft Copilot | Copilot logo ("effectively indescribable" per TechCrunch); a Microsoft design system page says a sparkle represents Copilot and should be paired with existing icons | partly | [35][36] |
| OpenAI | black dot (TechCrunch's description) | yes | [35] |
| GitHub Copilot | character/mascot style, not a sparkle (secondary source) | weak | [37] |
| Adobe, Figma | sparkles (secondary listing) | weak | [37] |
| Notion | not found | UNVERIFIED | none |
| Red Hat | sparkle on the upper left of UI icons, 2 px clear space, always paired with text; no brains or robots for AI features; robot reserved for chatbot avatars; do not use sparkle for "new" | yes (design system) | [16] |

### 2.3 Alternatives to the sparkle

- Chat bubble plus sparkle: supported by the Google finding that a compound glyph (microphone plus sparkle) beats the base glyph alone [14]; Red Hat likewise puts a sparkle on a base UI icon [16].
- Robot: Red Hat reserves it for chatbot avatars and says not to use it for AI features [16]; GitHub Copilot's use is a character [37].
- Wand: no source read evaluates wand icons; UNVERIFIED. Lucide has a `wand-sparkles` glyph [17].
- Brain: Red Hat says to avoid [16].

### 2.4 Open icon sets (checked directly in their repositories)

| Set | Relevant glyphs found (HTTP 200 on the SVG) | Licence |
|---|---|---|
| Lucide | `sparkles`, `sparkle`, `bot-message-square`, `message-circle-more`, `message-square-text`, `wand-sparkles`, `bot`, `brain-circuit`, `share`, `share-2` | ISC [17] |
| Tabler Icons | `sparkles`, `message-chatbot`, `robot`, `message-circle-bolt` | MIT [18] |
| Phosphor | `sparkle`, `chat-circle-dots`, `robot`, `magic-wand` | MIT [19] |
| Material Design icons / Material Symbols | repository licence file is Apache 2.0 (I did not confirm a "spark" glyph) | Apache 2.0 [20] |

Lucide's `sparkles` is tagged with the category `ai` and drawn as stroked 24x24 paths [17]. Because the set is ISC/MIT, the package can inline one or two SVG paths with attribution in the licence file, and let hosts replace the icon via a slot, CSS variable or option.

### 2.4b Vendor logos

`@raptrx/askai` ships neutral glyphs by default and puts brand marks behind a subpath, noting most vendors require marks to be unaltered and several require written permission [3]. Adopt the same stance: default to text and neutral glyphs; brand logos opt-in, unaltered, with a warning (trademark guidance itself not verified by me against each vendor's guidelines).

### 2.5 Accessibility

- Red Hat's rule is visible text beside any sparkle icon ("Research shows users need both text and an icon for clarity"); its page gives no ARIA guidance [16].
- NN/g: add text labels and tooltips [15].
- Implementation guidance (general web practice, my recommendation, not from a read source): visible label by default; decorative icon `aria-hidden="true"`; if icon-only, an accessible name ("Discuss this page with AI") and a tooltip; real `<a>`/`<button>` elements; `rel="noopener noreferrer"`, `target="_blank"` announced in the label ("opens in new tab"); keyboard-operable menu (arrows, Escape returns focus), as `@raptrx/askai` implements [3].

### 2.6 Recommendation: the icon

- Combine a speech bubble (conversation, "discuss") with a four-pointed sparkle in the corner (AI). This follows the "base glyph plus sparkle" compound result [14] and keeps "discuss" legible when the sparkle is ambiguous [15].
- Always render the label "Discuss with AI" (or "Ask AI") next to it; icon-only only as an explicit option [15][16].
- Pitfalls: a lone star-like sparkle reads as "favourite" [15]; do not reuse the iOS or Android share glyph for the primary button (it reads as share or upload) [29]; do not use sparkle for "new" [16]; avoid brain or robot [16]; do not recolour or approximate vendor logos [3]; keep contrast and a 44 px touch target (standard guidance, not sourced here).

## 3. Existing "ask AI about this page" widgets

Prompt quotes are given only where I could read the primary source. Mintlify, Vercel and Docusaurus pages do not publish the prompt text I could read.

### 3.1 Mintlify contextual menu
- What: a page-level dropdown, configured in `docs.json` under `contextual`. Options: `copy` ("Copies the current page as Markdown for pasting as context into AI tools"), `view`, `assistant`, `chatgpt`, `claude`, `perplexity`, `grok`, `aistudio`, `devin`, `windsurf`, MCP helpers (`mcp`, `add-mcp`, `cursor`, `vscode`, `devin-mcp`), `download-spec`, `download-pdf` (enterprise) [6].
- Custom options: objects with `title`, `description`, `icon` or `src`, and `href`, where `href` can be `{ base, query: [{key, value}] }` with placeholders `$page` (page content as Markdown), `$path`, `$mcp` [6].
- Prompt: the docs say each opens a conversation "with the current page as context"; the exact prompt text is not published on that page [6].
- Licence: proprietary platform feature.
- Gaps: tied to Mintlify; not usable on arbitrary sites.

### 3.2 Vercel docs
- "Copy page" dropdown (changelog 2025-07-18): copy as Markdown, or open in v0, Claude or ChatGPT; page content is loaded into the provider; no prompt text published [7].
- Whether nextjs.org has the same menu: UNVERIFIED.

### 3.3 GitBook
- "Page actions" setting; "Open in AI providers" action; a separate toggle for copy/view as Markdown; disabling Page actions also disables the docs MCP server at `~gitbook/mcp`; GitBook's AI policy says the action sends the current page directly to ChatGPT or Claude [8].

### 3.4 Fern
- `<Prompt>` component: copy button plus optional "Open in" actions (`cursor`, `claude`, `chatgpt`); first action is the primary button, others in a dropdown; custom actions via `page-actions` in `docs.yml`; later release allows any URL with a `{prompt}` placeholder (example: Perplexity search link) [9].

### 3.5 ReadMe.com
- No "Copy page / Open in ChatGPT" button found. ReadMe's changelog "Ask AI & llms.txt": every page readable as Markdown by appending `.md`, an `llms.txt` index, and a setting to show an "Ask AI" button in the sidebar (that is an on-site assistant) [38].

### 3.6 Stripe docs
- No "Open in ChatGPT" button confirmed. Stripe documents that appending `.md` to any docs URL returns Markdown to paste into an LLM [39].

### 3.7 Docusaurus plugins
- `docusaurus-plugin-copy-page-button` (portdeveloper): MIT, v0.8.7 (2026-11-27), about 8,100 weekly downloads; actions copy, view, ChatGPT, Claude, Gemini, (Perplexity per its README); optional build-time Markdown routes; warns AI actions fail on private docs because the services cannot fetch the URL; README lists React Native, Puppeteer, pnpm, Sui, Arbitrum docs among users [10][40].
- `@writechoice/docusaurus-theme-llms-txt` plus plugin: Copy page toolbar button whose ChatGPT/Claude actions open the page URL in `chatgpt.com` / `claude.ai/new` [10].
- Other doc tooling with the same pattern: `mkdocs-copy-to-llm`, `mkdocs-ask-ai`, `sphinx-ai-assistant` (PyPI) [10][41]. Also DatoCMS, dbt, Qlik, Coinbase CDP, Salesforce developer docs [6][38][42].

### 3.8 npm packages that are direct competitors

| Package | Version / date | Licence | Weekly downloads (2026-12-01 to 12-07) | What it does | Source |
|---|---|---|---|---|---|
| `ask-ai-widget` | 0.1.0, 2026-10-27 | MIT | 67 | Row or menu of 7 services; `<ask-ai>` element, React/Vue/Svelte components; lite entry; real `<a href>`; clipboard fallback for Gemini and DeepSeek; optional visitor question input; events `ask-ai:open`; CSS vars `--aai-*`; `llms.txt` for coding agents | [1][43] |
| `@raptrx/askai` | 2.0.1, 2026-09-20 | MIT | 45 | React split button (copy primary, deep links in menu), `<AskAILink>`, framework-free core (`buildPrompt`, `createAiPrompt`), 18 verified destinations, tiers, per-entry check dates, `createRegistry()`, truncation reporting, shadcn registry install, CLI `npx @raptrx/askai list` | [3] |
| `@emblemvault/ask-ai` | 0.1.1, 2025-12-24 | MIT | 613 | deep-link prompts to ChatGPT, Claude, Gemini, Grok, Perplexity; buttons and utilities | [2] |
| `@kanketsu/ai-share-btn` | 0.1.0, 2026-05-26 | MIT | 16 | headless React utilities, no UI | [4] |
| `ask-chatgpt-react` | n/a | not checked | n/a | in-page chat, not a link out | [44] |

Prompts quoted from primary sources:
- `ask-ai-widget` default template: `{instructions}\n\n{prompt}\n\n{context}\n\n{references}`; default context line `Context: {title} — {url}`; default predefined prompt "Explain this page." plus page context; with `input` the prompt becomes `{question}` [1][43]. URL form: `<service url>?q=<encoded prompt>` (chatgpt.com/, claude.ai/new, perplexity.ai/search, grok.com/, chat.mistral.ai/chat, with Gemini and DeepSeek copying to clipboard) [43].
- `@raptrx/askai`: the caller supplies `goal` and `content`; prompt composition and caps are in its core; it states Claude's real cap is about 14,000 characters, Grok about 7,500, Cursor 8,000, and that most destinations fill the composer and wait for Enter [3].

### 3.9 Browser-side "AI share" startups
- A search for startups returned only generic widget listings (for example Common Ninja "AI Share Buttons" and a Packagist `explorewithai-widget`); I found no funded browser-side company whose product is this button [45][46]. Absence of evidence only.

### 3.10 Gaps our package can fill
1. **Standardised, versioned destination registry** as data separate from UI, with provenance (documented/measured/assumed), tiers and check dates; `@raptrx/askai` has this, `ask-ai-widget` is leaner but has no tiers [1][3].
2. **Three renderers from one headless core** (single button, two-click panel, per-target buttons): the closest is `ask-ai-widget` (row and menu layouts) and `@raptrx/askai` (split button and links); neither presents a "preview the prompt, then send" panel as a first-class mode (the `ask-ai-widget` playground shows the prompt to the integrator, not the visitor) [1][3].
3. **Prompt ingredients beyond title and URL**: Markdown twin (`.md` URL, `llms.txt`), selected text, structured page metadata; docs platforms rely on Markdown pages [6][38][39][10].
4. **Private or logged-in pages**: AI services cannot fetch them, which is a documented limitation [10]. A copy-text-plus-open path (copy page text to clipboard, open the assistant) solves it.
5. **Native share and non-AI targets** in the same panel (Web Share API, copy link, email) following share-button conventions [28][12].
6. **Governance and trust**: "THE standard" needs a spec for the options (attributes, events, CSS variables), a stable `data-*` vocabulary, versioned destination data updates independent of the library release (the `@raptrx/askai` model: data arrives through npm) [3].
7. **Safety**: URL-prefill is an injection channel; a standard should not put untrusted page text into prompts without encoding and length caps, and should document it [21][3].

## 4. Standard terminology

Terms in use across the sources (useful for naming, docs and SEO):
- "Ask AI about this page", "Open in ChatGPT", "Summarize with AI", "AI share buttons" (ask-ai-widget's own synonyms) [1].
- "Contextual menu" (Mintlify), "Page actions" (GitBook, Fern), "Copy page" (Vercel, dbt, many) [6][7][8][9].
- "Deep link" / "prompt prefill" / "URL prefill" for the `?q=` mechanism [3][21].
- "Share intent" / "intent URL" is the share-button-world term for a URL that opens a network's composer pre-filled; Mintlify's Share-on-X example uses `x.com/intent/tweet` [6].
- "llms.txt" (an index file for LLMs) and "Markdown twin / `.md` URL" for page content for agents [38][39].
- "Kit" (AddToAny), "two-click solution" (heise) [11][32].
- Name-space note: "Share with AI" and "Discuss with AI" are my candidate labels; I did not search for existing packages named exactly that on npm beyond the names above.

## 5. Things you did not ask about but should know

1. **Deep links rot and some vendors changed behaviour**: Gemini has never supported URL prefill; Copilot prefill removed late 2025 per `@raptrx/askai` (it attributes this to a prompt-injection CVE; I could not find a primary Microsoft statement that prefill was removed, only that the Reprompt flaw was reported and patched, so treat the removal claim as UNVERIFIED) [3][21].
2. **Length caps**: Claude about 14,000 characters, Grok about 7,500 (measured/assumed by `@raptrx/askai`); send URL plus short context by default; offer copy for long content [3].
3. **Copy-first**: copy-to-clipboard has no ceiling and works everywhere; `@raptrx/askai` makes it the primary action [3].
4. **Real links**: render `<a href>` so middle-click, SSR and no-JS work (as `ask-ai-widget` does) [1].
5. **Fetching limits**: assistants cannot fetch intranet/private URLs; Docusaurus plugin docs say to limit actions to copy and view for private docs [10].
6. **Trademarks**: vendor logos need care [3].
7. **Telemetry**: both AI-button packages expose `onOpen`/events and claim no tracking; do the same, no analytics in core [1][3].
8. **Adjacent standards to align with**: `llms.txt`, MCP server URL helpers (Mintlify "Copy MCP server URL", "Connect to Cursor/VS Code") show docs platforms moving from "ask about this page" toward "connect your assistant to this site" [6]. A future target type "install MCP" is worth leaving a seam for.
9. **Registry hygiene**: package names are crowded and young; the first mover with a clear spec and an automated link-verification job (weekly, like `@raptrx/askai`) has the best claim to "standard" [3].

## 6. Verification notes and gaps

- Not fetched or unreadable: uxdesign.cc "Nobody asked for the sparkle button" (HTTP 403), Fast Company sparkle-emoji article (403), Socket.dev package page for `sphinx-ai-assistant` (403), shapeof.ai symbols page (404), raw READMEs for `@emblemvault/ask-ai` and `@kanketsu/ai-share-btn` on the guessed branch (404; their descriptions come from the npm registry).
- Not verified: exact prompt text used by Mintlify, Vercel, GitBook, Fern, and the Docusaurus plugin; Notion's AI icon; Shoelace share component; AddToAny and ShareThis licences and script sizes; ShareThis shutdown status (a search for it found nothing); material "spark" glyph existence; browser support table for `navigator.share` beyond MDN's "not Baseline".
- Queries not run (budget or relevance): bundle-size measurements via Bundlephobia for each share library; npm search for "share with AI" exact names; a check of GitHub Copilot, Notion and Figma brand guidelines; Material Symbols repository glyph listing.
- Popularity numbers are from the npm downloads API for one week and are estimates.

## REFERENCES

1. [ask-ai-widget README (agilek)](https://github.com/agilek/ask-ai-widget) and [llms.txt](https://raw.githubusercontent.com/agilek/ask-ai-widget/main/llms.txt)
2. [@emblemvault/ask-ai on npm](https://www.npmjs.com/package/@emblemvault/ask-ai) (metadata via the npm registry)
3. [@raptrx/askai README (aliarain)](https://github.com/aliarain/askai)
4. [@kanketsu/ai-share-btn on npm](https://www.npmjs.com/package/@kanketsu/ai-share-btn) (metadata via the npm registry)
5. [npm registry and downloads API, queried 2026-12-09](https://api.npmjs.org/downloads/point/last-week/ask-ai-widget)
6. [Mintlify: contextual menu](https://www.mintlify.com/docs/ai/contextual-menu.md)
7. [Vercel changelog: Open Vercel documentation pages in AI providers](https://vercel.com/changelog/open-vercel-documentation-pages-in-ai-providers)
8. [GitBook: extra configuration (Page actions)](https://gitbook.com/docs/manage-your-site/customization/extra-configuration)
9. [Fern: Prompt component](https://buildwithfern.com/learn/zh/docs/writing-content/components/prompt.md) and [Fern changelog 2025-12-15](https://buildwithfern.com/learn/docs/changelog/2025/12/15.md)
10. [DEV Community: copy-for-LLMs button for Docusaurus](https://dev.to/port/i-built-a-copy-for-llms-button-for-docusaurus-then-ethereum-and-sui-shipped-it-3d7l) and [Docusaurus copy-page-button showcase](https://portdeveloper.github.io/copy-page-button-showcase/docs/intro)
11. [AddToAny JavaScript API](https://www.addtoany.com/buttons/api/) and [Sharing customization](https://www.addtoany.com/buttons/customize/single_button_customize)
12. [Shariff (heise) on GitHub](https://github.com/heiseonline/shariff)
13. [sharer.js on GitHub](https://github.com/ellisonleao/sharer.js)
14. [Google Design: All That Sparkles Is AI](https://design.google/library/ai-sparkle-icon-research-pozos-schmidt)
15. [NN/g: The Proliferation and Problem of the Sparkles Icon](https://www.nngroup.com/articles/ai-sparkles-icon-problem/)
16. [Red Hat Design System: AI iconography](https://ux.redhat.com/ai-guidelines/iconography/)
17. [Lucide icons repository (ISC licence; sparkles.svg and tags)](https://github.com/lucide-icons/lucide)
18. [Tabler Icons repository (MIT)](https://github.com/tabler/tabler-icons)
19. [Phosphor Icons core repository (MIT)](https://github.com/phosphor-icons/core)
20. [Material Design Icons repository (Apache 2.0)](https://github.com/google/material-design-icons)
21. [Varonis: Reprompt](https://varonis.com/blog/reprompt) and [Malwarebytes coverage](https://www.malwarebytes.com/blog/news/2026/01/reprompt-attack-lets-attackers-steal-data-from-microsoft-copilot)
22. [ConsentStack: AddToAny vendor page](https://www.consentstack.io/vendors/addtoany) and [iubenda: AddThis and the GDPR](https://www.iubenda.com/en/help/124086-addthis-and-the-gdpr-how-to-be-compliant/)
23. [Privacy International: ShareThis tracking case study](https://www.privacyinternational.org/case-study/4403/tracking-service-sharethis-be-profiled)
24. [WordPress plugin directory: Shariff Wrapper](https://wordpress.org/plugins/shariff/) (heise description, MIT note via the OJS plugin)
25. [npm registry metadata for shariff, sharer.js, share-buttons](https://www.npmjs.com/package/sharer.js)
26. [react-share on npm](https://www.npmjs.com/package/react-share)
27. [@daviddarnes/share-button](https://npmjs.com/package/@daviddarnes/share-button), [@parsonic/share-button](https://cdn.jsdelivr.net/npm/@parsonic/share-button@1.4.1/README.md), [share-menu](https://github.com/dabolus/share-menu)
28. [MDN: Navigator.share()](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share)
29. [Wikipedia: Share icon](https://en.wikipedia.com/wiki/Share_icon) and [Gigazine: share icon styles (2014)](https://www.gigazine.net/gsc_news/en/20140612-share-icons/)
30. [Fast Company: Why isn't there a standard share button](https://www.fastcompany.com/3031872/why-isnt-there-a-standard-share-button)
31. [Drupal issue: AddToAny self-hosted script tracking pixel](https://www.drupal.org/node/1043316)
32. [dr-datenschutz.de: heise Shariff improves the 2-click solution](https://www.dr-datenschutz.de/like-button-und-datenschutz-heise-shariff-verbessert-2-klick-loesung/)
33. [uxdesign.cc: Nobody asked for the sparkle button](https://uxdesign.cc/nobody-asked-for-the-sparkle-button-ae54ab5065c6) (listed, not readable)
34. [9to5Google: new Gemini icon](https://9to5google.com/2025/06/30/new-gemini-icon/)
35. [TechCrunch: Apple joins the race to find an AI icon that makes sense](https://techcrunch.com/2024/06/15/apple-joins-the-race-to-find-an-ai-icon-that-makes-sense/)
36. [Genesys Spark: AI iconography](https://spark.genesys.com/latest/foundations/ai-foundations/ai-iconography-eHo6ir4h-eHo6ir4h) (search snippet on the sparkle-with-existing-icons guidance; attributed to a Microsoft design page in the search summary, not confirmed by me)
37. [LogRocket: where AI does and doesn't belong in UX design](https://blog.logrocket.com/where-ai-does-doesnt-belong-ux-design/) (search snippet only)
38. [ReadMe changelog: Ask AI and llms.txt](https://docs.readme.com/main/changelog/ask-ai-llms-txt)
39. [Stripe: building with LLMs](https://docs.stripe.com/building-with-llms)
40. [docusaurus-plugin-copy-page-button README](https://github.com/portdeveloper/docusaurus-plugin-copy-page-button)
41. [PyPI: mkdocs-copy-to-llm](https://pypi.org/project/mkdocs-copy-to-llm/)
42. [Salesforce Developers blog: bring developer docs into your AI tools](https://developer.salesforce.com/blogs/2026/11/bring-salesforce-developer-docs-into-your-ai-tools)
43. [Context7 index of ask-ai-widget llms.txt](https://context7.com/agilek/ask-ai-widget/llms.txt?tokens=10000)
44. [pkgstats: ask-chatgpt-react](https://www.pkgstats.com/pkg:ask-chatgpt-react)
45. [Common Ninja: AI Share Buttons](https://www.commoninja.com/widgets/ai-share-buttons)
46. [Packagist: explorewithai-widget](https://packagist.org/packages/markwinters/explorewithai-widget)
