# Research 1: AI chat products that accept a prefilled prompt by URL or URI

Date of research: 2026-12-09. Scope: which AI chat products take a prompt (and model, effort, search, project) from a URL, for a "Discuss with AI" share-style button npm package.

## Main finding

Only Anthropic's own surfaces (Claude Code in the terminal, VS Code, Desktop, mobile, claude.ai/code) and some open-source or niche chat UIs (Kagi, LibreChat, Open WebUI) document prefill URLs officially. For the big consumer chatbots (ChatGPT, Grok, Perplexity, Copilot, Meta AI, Gemini) the `?q=` pattern is community-observed, undocumented and has broken or changed repeatedly in 2025-2026. Plain `claude.ai/new?q=` stopped working in October 2025 and I found no confirmation that it works again. A robust package therefore needs per-provider adapters with a "prefill URL", a "clipboard then open" fallback, and a capability flag per parameter (model, effort, search), rather than one URL template.

## Summary table

Legend. Status: OFFICIAL = vendor documentation; COMMUNITY = forum, tool-maker or third-party report; UNVERIFIED = no usable evidence found. "Submit": P = prefill only (user presses send), A = auto-submits, ? = unclear. Dates are when I read the source (all 2026-12-09) unless a source date is given.

| Target | URL / URI shape | Submit | Model | Effort / thinking | Search / project | Length | Status | Notes |
|---|---|---|---|---|---|---|---|---|
| claude.ai chat (web) | `https://claude.ai/new?q=...` | Was A, now unclear | none known | none known | none known | n/a | COMMUNITY, broken Oct 2025 | [1][2][3] |
| Claude Desktop (chat) | `claude://claude.ai/new?q=...` | P | none documented | none documented | none documented | `q` truncated at about 14,000 chars | OFFICIAL | [4] |
| Claude Desktop (Code, Cowork) | `claude://code/new?q=...&folder=...` | P | none documented | none documented | `folder`, `file` | about 14,000 chars | OFFICIAL | [4] |
| Claude mobile app | `claude://code/new?q=...&repo=...&branch=...&mode=...` | P (implied) | `model` on the web-link form only | none | `repo`, `branch`, `mode` | not stated | OFFICIAL | [5][6] |
| Claude Code on the web | `https://claude.ai/code?prompt=...&repositories=owner/repo&environment=...` (alias `q`, `repo`); also `https://claude.ai/code/new?repo=..&mode=plan&q=..&model=..` | P | `model` (only in the mobile-app form of the link, ignored in browser) | none | `repositories`, `environment`, `prompt_url` | `prompt_url` exists for long prompts | OFFICIAL | [6][7] |
| Claude Code, terminal deep link | `claude-cli://open?q=...&cwd=...&repo=owner/name` | P | none documented | none documented | `cwd`, `repo` | `q` max 5,000 chars | OFFICIAL | [8] |
| Claude Code, VS Code | `vscode://anthropic.claude-code/open?prompt=...&session=...` | P | none documented | none documented | `session` | not stated | OFFICIAL | [9] |
| Claude Code CLI | `claude "prompt"` with `--model`, `--effort` | P (interactive); `-p` runs and exits | `--model` | `--effort low..max` | many flags | shell limit | OFFICIAL | [10] |
| Claude Code, JetBrains | no URI handler found | n/a | n/a | n/a | n/a | n/a | UNVERIFIED (not searched) | see gaps |
| ChatGPT | `https://chatgpt.com/?q=...` (+ `&hints=search`, `&model=...`, `&temporary-chat=true`) | A originally, then restricted; now unclear | `model=` reported ignored with `q=` (Dec 2024) | none known | `hints=search` | not stated | COMMUNITY plus security advisory; no official doc found | [11][12][13] |
| Gemini app | no native prefill found; `https://gemini.google.com/guided-learning?query=...` reported by an educator | P (reported) | none | none | Guided Learning mode | n/a | COMMUNITY, weak | [14][15][16] |
| Google AI Studio | feature requests only; no confirmed shape | n/a | requested, not confirmed | requested | requested | n/a | UNVERIFIED | [17] |
| Grok | `https://grok.com/?q=...` | ? (vendor marketing says A; unverified) | none found | none found | `#private` combination reported | recommended under 2,000 chars by a tool vendor | COMMUNITY | [18][19] |
| Perplexity | `https://www.perplexity.ai/search?q=...` | ? | none documented | none | userscript mentions `mode` | not stated | COMMUNITY | [20] |
| Microsoft Copilot (web) | `https://copilot.microsoft.com/?q=...` | Broken: shows query, input empty (Nov 2025 report) | none | none | none | n/a | COMMUNITY | [21] |
| GitHub Copilot app | `https://github.com/copilot/app/launch?open=<encoded ghapp://session/new?repo=..&mode=..&prompt=..>` | P | `ghapp://?select_model=ID` (separate link) | `mode` = plan, interactive, autopilot | `repo`, `pr`, `branch`, `agent` | none stated | OFFICIAL | [22] |
| Mistral Le Chat | none confirmed | n/a | n/a | n/a | n/a | n/a | UNVERIFIED | one search |
| DeepSeek | none confirmed | n/a | n/a | n/a | n/a | n/a | UNVERIFIED | one search |
| Meta AI | `https://www.meta.ai/?q=...` appears in an R package example only | ? | n/a | n/a | n/a | n/a | UNVERIFIED | [23] |
| Kagi Assistant | `https://kagi.com/assistant?q=...` (submits) or `?qvalue=...` (prefill only) | both | `profile=gpt-5` | none | `internet=true`, `lens=` | not stated | OFFICIAL | [24] |
| HuggingChat (chat-ui) | `?q=` starts a conversation; `?prompt=` prefills | q: A; prompt: P | by route, not parameter (inference) | none | none | n/a | COMMUNITY (commit records) | [25] |
| Poe | none found | n/a | n/a | n/a | n/a | n/a | UNVERIFIED | one search |
| t3.chat | one third-party guide says query-string prefill exists; no shape given | ? | n/a | n/a | n/a | n/a | UNVERIFIED | [26] |
| v0 (Vercel) | `?q=` | A, cannot be disabled (Oct 2025) | n/a | n/a | n/a | n/a | COMMUNITY (staff reply) | [27] |
| LibreChat (self-hosted) | `/c/new?endpoint=anthropic&model=..&effort=high&prompt=..&submit=true` | P or A (`submit=true`) | `model`, `endpoint` | `effort`, `thinking`, `reasoning_effort` | `web_search`, `agent_id` | not stated | OFFICIAL | [28] |
| Open WebUI (self-hosted) | `/?q=..&model=..&web-search=true&temporary-chat=true` | P | `model`, `models` | none | `web-search`, `tools` | not stated | OFFICIAL | [29] |

## Detail by target

### Anthropic: claude.ai chat (web)

A user reported on 2025-10-03 that `https://claude.ai/new?q=...` had worked until the previous day and then stopped submitting; the issue was redirected to support (2025-11-06) and locked, with no stated fix [2]. A plugin author's concept page says Claude's `?q=` "stopped working in October 2025" and falls back to copying the prompt to the clipboard and opening the entry page [3]. A January 2026 feature request for Claude Code on the web refers to the old parameter in the past tense (reported by a search summary of the issue [30]; I did not open the issue). The official support article for Claude Desktop does not mention any browser `claude.ai/new?q=` link [4]. I could not test a live browser here (login required), so the present behaviour of that URL is UNVERIFIED. Third-party prompt-link generators claim auto-submit [19][31]; they conflict with Anthropic's review-before-send design and are marketing pages.

### Anthropic: Claude Desktop and mobile (`claude://`)

Official support articles list: `claude://claude.ai/new`, `claude://claude.ai/chat/{id}`, `claude://claude.ai/project/{id}`, `claude://code/new`, `claude://cowork/new` [4]. Parameters: `q` (prefill, truncated at roughly 14,000 characters), `prompt` (alias for Code), `folder`, `file` (Code ignores `file`). Folders from links are untrusted and trigger a confirmation dialog. Links prefill and do not submit. No model, effort, thinking or search parameter is documented [4]. The mobile article documents `claude://code/new` with `q` (alias `prompt`), `mode` (`plan` or `code`), `repo`, `branch`; same links work as universal links at `https://claude.ai/code/new?...` and open in the browser if the app is absent [5]. The Claude Code mobile page adds a `model` parameter (a model ID, requires a recent app version, ignored when the person cannot pick that model, when the org sets the model, or when it would grant Auto mode) and notes the browser fallback ignores `branch`, `mode`, `model` [6]. A July 2026 bug report says a Cowork deep link may not commit when the app is already running (from a search summary of an issue page I did not open [30]).

### Anthropic: Claude Code on the web

`https://claude.ai/code?prompt=...&repositories=owner/repo&environment=...`; `q` and `repo` are aliases; `prompt_url` fetches prompt text from a URL (must allow cross-origin requests; ignored if `prompt` is set) for prompts too long for a query string. Values must be URL-encoded. The doc positions this for "a button in your issue tracker" [7]. This is the closest official precedent to the package's use case. No model or effort parameter on the browser form [6][7].

### Anthropic: Claude Code terminal (`claude-cli://`), VS Code, CLI

`claude-cli://open?q=...&cwd=...&repo=...`: opens a new terminal window with the prompt in the input box, not sent until Enter. `q` max 5,000 characters; a warning "Prompt from an external link" is shown, with a character count above 1,000 [8]. The handler is registered only after the user has sent a message in an interactive session on that machine (so a first-time user's click does nothing) [8]. GitHub strips non-http(s) links in Markdown (README, issues, wikis), so the docs advise a code block there [8][9]. VS Code: `vscode://anthropic.claude-code/open?prompt=...&session=...`; prefilled, not submitted; "the only documented deep link that prefills a prompt" in the VS Code page; also a keybinding command with `args.prompt` [9]. There is also an `install-plugin` URI [9]. CLI: `claude "query"` starts an interactive session with an initial prompt; `--model` takes an alias or full name; `--effort` takes `low`, `medium`, `high`, `xhigh`, `max`, `ultracode` [10]. Model and effort are therefore only settable by command line, not by link. JetBrains: I did not search for a JetBrains URI handler; UNVERIFIED.

### ChatGPT

No official documentation found. An OpenAI developer-docs address I guessed (`.../guides/chatgpt-deep-links`) returned 404, which proves nothing about the feature [32]. Forum evidence: `chatgpt.com/?q={searchTerms}&hints=search` used as a browser search engine, `&temporary-chat=true` added to avoid history; a moderator said `?prompt=` or `?q=` are not a documented integration mechanism for Custom GPTs and may change without notice [11]. A 2024-12-28 bug report says `model=` is ignored (defaults to GPT-4o) when `q=` is present [33]. Security: Tenable advisory TRA-2025-22 (published 2025-07-15, reported 2025-04-15) says `?q=` was "automatically inserted into the chat input and submitted, without requiring user confirmation", that model and `searchHint` could also be chosen by the attacker, and that OpenAI later improved `safe_url` handling and "added auto-submit protections based on the sec-fetch-site header" (July 2025); the advisory does not say whether auto-submit is now fully off [12]. My inference (labelled as such): cross-site link clicks are probably the case the protection targets, so a share button may land on a prefilled but unsent box; this needs a live test.

### Gemini and AI Studio

I found no native URL prefill for gemini.google.com. Search results show only extensions and userscripts that read `?q=` or `?prompt=` themselves [14]. A Google AI developer forum thread (2025-03-21) asking for this has no official answer [15]. One educator's post (2025-12-15) documents `https://gemini.google.com/guided-learning?query=...` which prefills the prompt bar with Guided Learning on [16]; this is a single non-official source. AI Studio: a community thread (2025-04-03) proposes `aistudio.google.com/app/prompts/new_chat?model=...&prompt=...` as a feature idea and lists later feature requests (temperature, grounding, share-and-auto-submit, 2025-11-12); nothing confirmed [17]. Gemini's Chrome omnibox integration uses a request header, not a URL parameter [14].

### Grok, Perplexity, Meta AI

Grok: `grok.com/?q=hi` fills the box per a Reddit report; combining with `#private` failed, and a Grok developer said a combined form was being added [18]. A link-generator vendor says Grok submits on load, recommends under 2,000 characters, and says there is no model parameter [19]; vendor claims are unverified. Perplexity: community examples use `https://www.perplexity.ai/search?q=` [20]; a userscript created 2025-12-16 uses its own `s` and `mode` parameters (that is the script's convention, not Perplexity's) [20]. Perplexity's official docs I fetched cover only the API [34]. Meta AI: one R package emits `https://www.meta.ai/?q=...`; Meta's help page does not mention URL parameters [23].

### Microsoft Copilot

A Microsoft Q&A thread (2025-11-07, activity to 2026-03-13) reports `copilot.microsoft.com/?q=` no longer fills the chat input: the page shows the query as a heading and the input is empty. No Microsoft response [21]. GitHub Copilot's desktop app has an official, well-specified scheme: `ghapp://session/new?repo=&mode=&prompt=` wrapped in `https://github.com/copilot/app/launch?open=<url-encoded app link>`; prefilled; separate `select_model` link; docs advise against secrets in URLs [22].

### Kagi, HuggingChat, Open WebUI, LibreChat, v0

Kagi (official): `q` submits immediately, `qvalue` prefills only, `profile=gpt-5` selects the model, `internet=true|false`, `lens=` [24]. Open WebUI (official): `q` places a prompt in the input (user sends), `model`, `models`, `web-search=true`, `temporary-chat=true`, `tools`; actions such as `load-url` and `call` require a confirmation dialog [29]. LibreChat (official): `prompt` (or `q`), `endpoint`, `model`, `submit=true`, `effort`, `thinking`, `web_search`, `reasoning_effort`; admins can disable auto-send with `interface.autoSubmitFromUrl`; parameters are stripped from the address bar after reading [28]. These two are the best existing vocabulary for "model, effort, search" in a URL. HuggingChat's open-source chat-ui added `?q=` (starts a conversation) and later `prompt` (prefills and clears the parameter) [25]. v0: a staff member said on 2025-10-09 there is no way to stop `?q=` auto-submitting [27].

### Poe, t3.chat, Mistral Le Chat, DeepSeek

One search each; nothing usable. Poe results showed only bot URLs and a create-bot page [35]. t3.chat appears in a third-party guide's list of products with "query-string prefills" but with no parameter name [26]. Mistral and DeepSeek returned only unrelated products [36][37]. All four are UNVERIFIED, not "unsupported".

## How existing products do it ("Open in ChatGPT / Claude" menus)

I could not retrieve the exact URL templates of any of them, so treat the following as partial.

- Mintlify: the contextual menu has built-in ids `chatgpt`, `claude`, `perplexity`, `grok`, `aistudio` ("open a conversation in that tool with the page as context"), plus `copy`, `view` (page as Markdown), `mcp`, `cursor`, `vscode`; for custom options, `$page` inserts the page Markdown, `$path` the path, `$mcp` the MCP URL [38]. The page does not publish the built-in URL templates, and the docs page is client-rendered so curl showed none. A web search for the template did not find it. To get them, inspect the rendered links on a live Mintlify site (not done).
- GitBook: searches found no "Open in ChatGPT" feature; GitBook documents `.md` URLs and an "ask" API instead [39]. Treat as UNVERIFIED.
- Vercel docs: not searched.
- starlight-llm-actions (an open-source Astro Starlight plugin) is the nearest published design: strategies `url-prompt` (ChatGPT `https://chatgpt.com/?q=`, Perplexity, T3, Grok, DuckDuckGo, Kagi, AI Studio, You.com, GitHub Copilot `?prompt=`), `clipboard-open` (Claude, Gemini, DeepSeek, Le Chat, HuggingChat, Phind: copy to clipboard, open the entry page), `inline-content` (Cursor `https://cursor.com/link/prompt?text=...`, default 8,000-byte cap, then fall back to a prompt that references the page URL) [3]. Its claim that Copilot `?prompt=` was "documented in December 2025" is not confirmed by anything I opened; and it contradicts the Copilot regression report [21].
- Cursor: `cursor.com/link/prompt?text=` is from [3] only (community plugin), not Cursor docs.

## Can the product's URL-fetch tool read a public URL in the prompt?

- Claude API web fetch tool (official): fetches only URLs that appeared earlier in the conversation (user messages, tool results); refuses URLs blocked by `robots.txt`, private addresses, or URLs that look like they contain a credential; returns `url_too_long` above 250 characters; does not render JavaScript; text, HTML and PDF only [40]. This is the API tool; the claude.ai product's limits may differ and I did not verify them. Practical consequence: keep the page URL short and server-rendered, and do not block the vendor's user-agent in `robots.txt`.
- ChatGPT, Gemini, Grok, Perplexity, Copilot, Kagi: I did not verify their fetch behaviour (UNVERIFIED). A fetch of `https://developers.openai.com/api/docs/bots` was attempted and not completed.
- Appending `.md` to documentation URLs is a pattern two vendors use (OpenAI learning site, GitBook) [39]; useful as an optional "markdown URL" input for the package.

## Terminology

Terms used by the sources: "deep link" and "pre-fill sessions" (Anthropic) [7][8]; "query parameter(s)" and "URL parameters" (LibreChat, Open WebUI, Palantir docs) [28][29]; "prefilled prompt links" and "prefill URL" (community) [19]; "custom URL scheme" for `claude-cli://`, `claude://`, `ghapp://` [8][22]; "universal links" for the https form that opens an installed app [5]. Good search terms for follow-up: "prompt prefill URL", "URL query prompt injection" (security literature).

## Things you did not ask about

1. Auto-submit is a security issue, not just a convenience. Tenable showed a link can inject instructions that run in the clicker's account [12]. Vendors are moving to prefill-only with a warning (Claude "Prompt from an external link", confirmation dialogs) [8][4]. The package should never promise auto-submit and should say "opens with your prompt ready".
2. Privacy of the prompt in the URL: the URL goes to the vendor's servers and, if the user is not logged in, through login redirects; GitHub's docs explicitly say not to put secrets or sensitive content in deep-link prompts [22]. Browser history, proxy and server logs also see the URL (general knowledge, no source fetched). Keep prompts to a page URL plus a fixed instruction, never page content or user data.
3. Referrer: opening a vendor from your page can send your page URL in the `Referer` header unless you use `rel="noopener noreferrer"` or a `Referrer-Policy`; I did not fetch a source for this (general knowledge). Note the opposite trade-off: the vendor may want the referrer, and the prompt already contains the page URL.
4. URL length: RFC 9110 recommends all senders and recipients support at least 8,000 octets of URI [41]. Documented product limits: `claude-cli` `q` 5,000 characters [8]; Claude Desktop `q` about 14,000 characters [4]; Cursor plugin default 8,000 bytes [3]; Claude API fetch tool URL 250 characters [40]; a vendor suggests 2,000 for Grok [19]. I did not obtain browser or CDN limits (a Cloudflare page I tried returned 404), so treat any number beyond these as an estimate. Recommendation (estimate): stay under 2,000 characters total.
5. Custom-scheme links are blocked or stripped in some places: GitHub Markdown strips them [8]; they only work if the handler is installed and registered [8]. A package needs both an https form and a scheme form, and copy-to-clipboard for the CLI.
6. Handler registration is per-machine: a `claude-cli://` click does nothing until the user has used Claude Code interactively [8].
7. Logged-out and plan gating: Claude Code web needs a plan with Claude Code access and GitHub connected; mobile links "won't work" without Claude Code access [5][7].
8. Rapid change: at least four vendors changed behaviour in 2025-2026 (Claude web, ChatGPT, Copilot, v0), so the package should ship a data-driven provider table with a "last verified" date and a test that can be run against live URLs.

## Design implications for the package (my synthesis, not sourced)

- Provider table as data: id, label, url builder, submit semantics, supported options (model, effort, search), max length, status (official / community), lastVerified.
- Strategies: `url` (prefill), `scheme` (deep link), `clipboard-open` (copy then open), `command` (copy a CLI string such as `claude --model X --effort Y "prompt"`).
- Model and effort in a link are officially possible only for: mobile link `model` [6], Kagi `profile` [24], LibreChat and Open WebUI `model`/`effort` [28][29], GitHub Copilot app `select_model` [22]. For Claude Code CLI use the command strategy [10].
- Default prompt template "Read <url>. Reply only that you are ready." is well suited to prefill-only products and to fetch tools that require the URL to be in the user message [40].

## Not verified, queries not run

No search was refused. Searches I did not run (so "no finding" does not apply): JetBrains Claude Code URI handler; Vercel docs "Open in" menus; Mintlify built-in URL templates (inspect live site); live behaviour tests of every URL (no browser session with logins); ChatGPT, Gemini, Grok, Perplexity fetch-tool behaviour; Mistral Le Chat help centre; DeepSeek help; Poe share links; t3.chat docs; browser URL length limits (Chrome, Firefox, Safari); referrer-policy sources; Docusaurus and other docs frameworks' AI buttons; GitHub issue 19023 (read only through search summary). Roughly 30 searches and about 30 page fetches were used.

## REFERENCES

1. [Claude Code docs: Launch sessions from links](https://code.claude.com/docs/en/deep-links) (read 2026-12-09; same content cited as [8]).
2. [anthropics/claude-code issue 8827: Submission of prompt via URL parameter stopped working](https://github.com/anthropics/claude-code/issues/8827) (opened 2025-10-03; read via gh).
3. [starlight-llm-actions: concepts](https://holdenhewett.github.io/starlight-llm-actions/getting-started/concepts/) (community plugin).
4. [Claude support: Open Claude Desktop with a link](https://support.claude.com/en/articles/14729294-open-claude-desktop-with-a-link)
5. [Claude support: Open the Claude mobile app with a link](https://support.claude.com/en/articles/14898120-open-the-claude-mobile-app-with-a-link)
6. [Claude Code docs: Claude Code on mobile, Start a session from a link](https://code.claude.com/docs/en/mobile)
7. [Claude Code docs: Get started with Claude Code in the cloud, Pre-fill sessions](https://code.claude.com/docs/en/web-quickstart)
8. [Claude Code docs: Launch sessions from links (claude-cli://)](https://code.claude.com/docs/en/deep-links)
9. [Claude Code docs: VS Code extension](https://code.claude.com/docs/en/vs-code)
10. [Claude Code docs: CLI reference](https://code.claude.com/docs/en/cli-reference)
11. [OpenAI community: Query parameters in chatgpt](https://community.openai.com/t/query-parameters-in-chatgpt/1027747) (via search result summary; thread not opened)
12. [Tenable TRA-2025-22: OpenAI ChatGPT Prompt Injection via ?q= Parameter in Web Interface](https://www.tenable.com/security/research/tra-2025-22)
13. [OpenAI community: URL query param to open chat with initial message](https://community.openai.com/t/url-query-param-to-open-chat-with-initial-message/64167) (via search summary only)
14. [gemini-url-prompt (community extension) and related extension listings](https://github.com/elliot79313/gemini-url-prompt) (via search summary; not opened)
15. [Google AI developers forum: Can the Gemini API enable a website to open Gemini with a prefilled prompt](https://discuss.ai.google.dev/t/can-the-gemini-api-enable-a-website-to-open-the-gemini-site-with-a-text-prompt-pre-filled-by-that-website/73828)
16. [Learning in Hand: Preload learning prompts for students in Google Gemini](https://learninginhand.com/blog/2025/12/15/preload-learning-prompts-for-students-in-google-gemini)
17. [Google AI developers forum: Set prompt to aistudio via url query parameter](https://discuss.ai.google.dev/t/set-prompt-to-aistudio-via-url-query-parameter/77309)
18. [Reddit r/grok thread via mirror, as returned by search](https://redlib.hbubli.cc/r/grok/comments/1kv54vn/help_needed_combining_groks_private_chat_mode) (search summary only)
19. [U2L: Grok prompt link generator](https://u2l.ai/tools/grok-prompt-link-generator) (vendor marketing page)
20. [Greasy Fork: Perplexity Search with Mode](https://greasyfork.org/scripts/559123-perplexity-search-with-mode) (search summary; includes Drafts action and gist examples)
21. [Microsoft Q&A: Copilot Web App ?q= parameter no longer populates chat input (regression)](https://learn.microsoft.com/en-us/answers/a/12369238)
22. [GitHub Docs: Open the Copilot app with deep links](https://docs.github.com/en/copilot/how-tos/github-copilot-app/open-with-deep-links)
23. [searcher R package: ask_meta_ai](https://r-pkg.thecoatlessprofessor.com/searcher/reference/ask_meta_ai.html) (search summary only)
24. [Kagi Help: Assistant](https://help.kagi.com/kagi/ai/assistant.html)
25. [huggingface/chat-ui commit: Add support for ?q query parameter](https://app.semanticdiff.com/gh/huggingface/chat-ui/commit/b3126313a2947cf1b30c1338c36f12ca04dda1b0) (search summary only)
26. [starlight-llm-actions: concepts](https://holdenhewett.github.io/starlight-llm-actions/getting-started/concepts/) (same as [3]; lists t3.chat without a shape)
27. [Vercel Community: Query parameters in v0 preventing auto-submit](https://community.vercel.com/t/query-parameters-in-v0-preventing-auto-submit/24457)
28. [LibreChat docs: Query Parameters](https://www.librechat.ai/docs/features/url_query)
29. [Open WebUI docs: URL Parameters](https://docs.openwebui.com/features/chat-conversations/chat-features/url-params)
30. [claudeissues.com mirror: URL parameters for Claude Code on the Web (issue 19023)](https://claudeissues.com/issue/19023-feature-url-parameters-for-claude-code-on-the-web-pre-fill-prompts-with-user-con) and [Cowork deep link issue 73593](https://claudeissues.com/issue/73593-bug-cowork-claude-cowork-new-q-prompt-renders-but-doesnt-commit-when-app-already) (search summaries only; the mirror host did not resolve when fetched)
31. [U2L: Claude prompt link generator](https://u2l.ai/tools/claude-prompt-link-generator) (vendor marketing; search summary)
32. [OpenAI developers: guessed ChatGPT deep-links guide address](https://developers.openai.com/api/docs/guides/chatgpt-deep-links) (returned HTTP 404)
33. [OpenAI community: Using the q= URL parameters defaults the model to GPT4o](https://community.openai.com/t/using-the-q-url-parameters-defaults-the-model-to-gpt4o-even-if-you-explicitly-pass-a-model-via-the-url-using-model/1074025)
34. [Perplexity API docs: Search quickstart](https://docs.perplexity.ai/guides/search-quickstart) (API only, no web-app URL parameters)
35. [Poe creator docs: API bots overview](https://creator.poe.com/docs/api-bots/overview) (search result; no prefill parameter found)
36. [LibreChat query parameters, returned for the Mistral search](https://www.librechat.ai/docs/features/url_query) (no Mistral-specific source)
37. [DeepSeek API docs: Chat prefix completion](https://api-docs.deepseek.com/guides/chat_prefix_completion) (API feature, unrelated to web URL prefill)
38. [Mintlify docs: Contextual menu](https://www.mintlify.com/docs/ai/contextual-menu)
39. [GitBook docs: AI assistant](https://gitbook.com/docs/ai-and-search/gitbook-ai-assistant) (search result summary; `.md` and ask API)
40. [Claude API docs: Web fetch tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-fetch-tool)
41. [RFC 9110: HTTP Semantics, section 4.1 URI References](https://www.rfc-editor.org/rfc/rfc9110.html#section-4.1)
