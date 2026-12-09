# Theme 2: ways a web page can forward a prompt plus page content to an AI system, other than a prefilled web URL

Date: 2026-12-09. Scope: the menu of options for the pluggable "forward" seam of a "Discuss with AI" button package. Prefilled web-chat URLs (claude.ai/new?q=, chatgpt.com/?q=) belong to theme 1 and appear here only where they touch another mechanism.

Method: about 24 web searches, about 20 page fetches of primary documentation, and one header probe of five AI web apps (own measurement, 2026-12-09). No search or fetch was refused. Many pages were read through a summarising fetch tool, so exact wording of quotes should be re-checked on the source page before it goes into user-facing docs. Estimates are labelled "estimate". Where something could not be verified, the text says so.

## Summary table

Feasibility and verdict are for a generic embeddable button (any origin, no extension, no backend), unless stated.

| # | Mechanism | Feasible today | Support | Main risk | Verdict |
|---|---|---|---|---|---|
| 1 | Clipboard copy then open the app (copy prompt, then open or tell the user to paste) | Yes, always | Chromium, Firefox, Safari with gesture rules [9][10][11] | Safari gesture loss after await; target app never sees page context except what you paste | **Default fallback**, always present |
| 2 | Web Share API (`navigator.share`) | Yes on mobile and some desktop | Chrome 128+ desktop, Edge 93+, Safari 12.1+, Firefox unclear [1][2] | The user picks the app; what the app does with shared text is app-defined and mostly undocumented | **Optional adapter**, on by default on touch devices, feature-detected |
| 3 | Web Share Target (page receives shares) | Yes for installed PWAs | Chrome 89+ desktop, Android Chrome; not Safari or iOS [3][4][5] | Only relevant if the host is itself a PWA | **Document only** |
| 4 | Claude Code CLI launched by custom URL (`claude-cli://open?q=&cwd=&repo=`) | Yes, on the user's own machine, after one-time registration | macOS, Linux, Windows desktop only [20] | Prompt capped at 5,000 characters; no model or effort parameter; handler must exist; not clickable in GitHub markdown | **Optional adapter** (named target "Claude Code") |
| 5 | Claude Desktop and mobile links (`claude://code/new?q=`, `claude://claude.ai/new?q=`, `https://claude.ai/code/new?q=`) | Yes | Desktop macOS, Windows, Linux; iOS and Android for Code routes [21][22] | Prompt about 14,000 characters; no model or effort; some parameters ignored by plan or account | **Optional adapter** (theme 1 overlaps) |
| 6 | VS Code extension URI (`vscode://anthropic.claude-code/open?prompt=`) | Yes, if the extension is installed | Desktop VS Code [23] | Same pre-fill-not-send behaviour; installed-only | **Optional adapter** |
| 7 | Copy-a-command (`claude --model X --effort Y "prompt"`) | Yes | Any terminal [19] | Shell injection if the command is built from page text | **Optional adapter**, the only route that carries model and effort |
| 8 | GitHub `@claude` mention | Yes, for repos with the action installed | github.com [24] | Triggers an agent with repo write access from a comment | **Document only** |
| 9 | Markdown mirror of the page (`.md`, `Accept: text/markdown`, `llms.txt`, "copy page") | Yes, the host's own job | Any [13][14][15][16] | Private pages are unreadable by a remote agent | **Default building block**: the payload should carry a markdown URL and/or text |
| 10 | Remote MCP server or resources exposing the page | Yes, needs a backend and OAuth | claude.ai custom connectors need a public URL [18] | Confused deputy, token passthrough, prompt injection [17] | **Document only** for the package; the right route for private content |
| 11 | WebMCP (`document.modelContext`) | Experimental | Chrome flag and origin trial; spec is a Community Group draft, not W3C Standards Track [29][30][31] | Unstable API; tool descriptions are an injection surface [30] | **Document only**, watch |
| 12 | Chrome built-in Prompt API (on-device Gemini Nano) as an in-page target | Yes on capable desktops | Chrome 148 web, 138 extensions; desktop only; 22 GB free disk [32] | Hardware gate, English plus four languages, download | **Optional adapter** ("Discuss on device", private content) |
| 13 | Browser-agent extensions (Claude in Chrome, Gemini in Chrome, Atlas, Comet) | No public page-to-assistant API found | n/a | The only message channels found were vulnerabilities [26][27][28] | **Avoid** (do not try to drive them); document that they already see the page |
| 14 | postMessage to an embedded chat iframe | Only for a chat the host controls | Baseline [36] | Major AI web apps refuse framing (probe below) [42] | **Optional adapter** for the host's own assistant; **avoid** for vendor UIs |
| 15 | Desktop app deep links for other vendors (ChatGPT desktop `codex://new?prompt=`) | Yes | Desktop app only [38] | Undocumented for others; pre-fill not send | **Optional adapter**, theme 1 |
| 16 | `mailto:` | Technically yes | Everywhere | About 2,000 character practical limit; no AI reads email [12] | **Avoid** |
| 17 | Local helper server on localhost called from the page | Possible | Chrome prompts for Local Network Access from 142 [33] | Arbitrary command execution surface [17] | **Avoid** (the OS custom protocol does the same job) |

## Main finding

The strongest options split into three tiers. (1) A universal floor: clipboard copy plus an "open the app" link, with the payload carrying a Markdown URL and Markdown text. (2) Native handoffs that pre-fill but never send: Web Share on touch devices, `claude-cli://`, `claude://`, `https://claude.ai/code/new`, `vscode://anthropic.claude-code/open`. (3) Everything that tries to drive a browser agent, embed a vendor UI, or open a local server should be avoided. No documented link format carries model or effort for Claude surfaces; only the CLI flags do, so those settings can only be honoured by generating a command for the user to run [19][20][21][22][23].

## 1. Clipboard with a handoff

What it is: write the prompt (plus content, or a URL to it) to the clipboard, then open the target app or tab, and tell the user to paste. It works for any target that has no deep link, including ones that appear in future.

Facts:
- The Async Clipboard API is secure-context only and not available in Web Workers. Writing requires either the `clipboard-write` permission or transient user activation in Chromium; Firefox and Safari require transient activation and do not support the clipboard permissions [9].
- In Chromium, iframes need the `clipboard-read` or `clipboard-write` Permissions-Policy grants [9]. A button embedded by an iframe widget therefore needs `allow="clipboard-write"` on the host side.
- `writeText` handles plain text. `write` with a `ClipboardItem` can carry several representations, for example `text/html` and `text/plain`; browsers must support `text/plain`, `text/html`, `image/png`, and some allow only one item per write [9].
- Safari ties a clipboard write to the user gesture and rejects the write if an async call sits between the click and the write. The documented workaround is to pass a Promise as the `ClipboardItem` value instead of awaiting first [10][11]. These sources are 2021 to 2024 bug reports, so re-test on current Safari.
- Rich versus plain: for AI chat boxes, plain Markdown is the safer default (Mintlify's own "Copy page" copies Markdown [16]). Writing both `text/html` and `text/plain` is possible [9], but how a given chat input treats pasted HTML was not verified in this pass.

UX patterns worth copying (from the docs-site ecosystem, see section 9): a split button where the main action copies, and a menu lists the targets; a toast confirming "Copied, paste into the chat"; a visible textarea fallback with the text pre-selected when the write is rejected (design suggestion, not sourced).

Do both in one click: copy first, then open the app in the same gesture. Whether a popup blocker lets `window.open` follow an awaited clipboard write was not verified; the safe order is to start both synchronously.

Verdict: default fallback, always shown.

## 2. Web Share API and Web Share Target

`navigator.share()` shares text, links, files and other content to a share target chosen by the user, must be called from a user gesture, and is marked limited availability by MDN [1]. `navigator.canShare()` is the feature test for files, and the API is gated by the `web-share` Permissions Policy [1]. Desktop support: the web-features dataset lists Chrome 128 (released 2024-08-20) and Edge 93, Firefox unknown; web.dev lists Safari 12.1 and Firefox behind a flag; the sources disagree about Firefox [2]. Treat Firefox as unsupported (estimate).

Which AI apps register as share targets (what was found, all weak):
- Android: the standard mechanism is the `ACTION_SEND` intent [8]. A community post reports that the ChatGPT Android app accepts images and files through the share intent and opens an image-intake composer, and is not a direct-share target [7]. A third-party comparison says Gemini and Claude have share-sheet integration, but it is a secondary source and I could not confirm that Claude accepts shared text [7]. Treat any Android list as unverified; test on a device.
- iOS: Anthropic documents selecting text and sending it to Claude through the Share menu, built on App Intents and Shortcuts, iOS 18 and above [6]. Whether a Web Share from Safari lands in that flow with the shared URL and text intact was not verified.
- Desktop: no authoritative list found. On desktop, `navigator.share` mostly offers system targets such as mail and messaging; AI apps are not documented as targets (not verified).

What the receiving AI app does with the text (pre-fill, auto-send, attach as a file) is app-defined and was not found documented for any of them.

Web Share Target is the reverse direction: an installed PWA declares `share_target` in its manifest to receive shares. It needs the app installed on every platform and is supported in Chrome 89+ desktop and Android Chrome; Safari on macOS and iOS do not support it, and WebKit bug 194593, filed in 2019, was still being asked about in May 2025 [3][4][5]. It matters only if a host app is a PWA that wants to receive pages from elsewhere.

Verdict: Web Share is an optional adapter, shown by default only when `navigator.canShare(payload)` is true and the device is touch; Web Share Target is document only.

## 3. Claude Code and Claude apps: ways to start with a first prompt

CLI [19]:
- `claude "query"` starts an interactive session with an initial prompt. `claude -p "query"` is print mode: answer, then exit. `claude -c` continues the latest conversation in the directory. `claude -r "<session>" "query"` resumes by ID or name.
- `--model` takes an alias (`sonnet`, `opus`, `haiku`, `fable`) or a full name. `--effort` takes `low`, `medium`, `high`, `xhigh`, `max` or `ultracode`; available levels depend on the model, and `ultracode` needs v2.1.203 or later. `--permission-mode` accepts `default`, `acceptEdits`, `plan`, `auto`, `dontAsk`, `bypassPermissions`. `--name` sets a display name. `--append-system-prompt` appends to the system prompt. `--add-dir` adds directories. `--cloud "task"` creates a cloud session (`--remote` is a deprecated alias).
- Because the CLI is the only surface where model and effort are command-line flags, a "copy command" target is the way to honour model and effort. Build it with strict quoting, or pass only a fixed instruction plus a URL; never interpolate page text into a shell string.

Custom URL scheme `claude-cli://` [20]:
- Format: `claude-cli://open` plus optional `q` (prompt, maximum 5,000 characters, URL-encoded, `%0A` for newlines), `cwd` (absolute path; UNC paths and `..` rejected) and `repo` (GitHub `owner/name`; resolved to a clone Claude Code has seen; falls back to the home directory). `cwd` wins over `repo`.
- The prompt is pre-filled and not sent; a warning line "Prompt from an external link" stays visible, and for prompts over 1,000 characters it adds the character count and a note to review the full text. Permission rules, `CLAUDE.md` and trust prompts apply as usual [20].
- Registration happens on the user's machine when they send anything in an interactive session (starting one and sending nothing does not register) or start `claude agents` in a trusted folder. It writes user-level locations only (macOS app bundle in `~/Applications`, a Linux `.desktop` file, a Windows `HKCU` key). It can be disabled with `disableDeepLinkRegistration` [20].
- The session always opens locally on the machine where the link was clicked, in a detected terminal emulator [20].
- GitHub-rendered Markdown strips `claude-cli://` links, so the label shows with no link [20].
- There is no `model` or `effort` parameter in the documented format [20]. Whether a pre-filled `/model` slash command in `q` would work was not tested (idea only).
- No official way to detect whether the handler is installed was found. A click on an unregistered handler "does nothing" per the troubleshooting section [20]. A timeout-and-fallback pattern (try the link, then show "copy command" after a short wait) is a design suggestion, not sourced.

Claude Desktop `claude://` links [21]:
- `claude://claude.ai/new?q=` (pre-fills a new chat; user reviews before sending), `claude://code/new?q=&folder=` (`prompt` is an alias for `q`; `folder` is an absolute path, confirmation dialog always shown; `file` accepted but not currently supported), `claude://cowork/new`, plus chat and project links by ID. All values must be URL-encoded; `q` is truncated at roughly 14,000 characters. macOS, Windows and Linux; the OS launches the app if it is not running. No `model` or `project` parameters are documented [21].

Claude mobile and web [22]:
- `claude://code/new?q=...&repo=...&branch=...` and `mode=plan|code`. The same routes work over HTTPS: `https://claude.ai/code`, `https://claude.ai/code/{session-id}`, `https://claude.ai/code/new?...`. With the app installed the OS opens the app, otherwise the browser. `mode` and `repo` are silently ignored when unavailable; links fail without Claude Code access [22]. This is the only documented route that works on a phone or tablet. The article does not mention a `claude.ai/new` route [22].
- For the plain web chat `https://claude.ai/new?q=`, I found no official documentation; a user-filed GitHub issue reports it stopped working, and third-party extension pages claim `?prompt=` works (unverified here); this is theme 1's territory.

IDE: the VS Code extension registers `vscode://anthropic.claude-code/open` with `prompt` (pre-filled, not submitted) and `session` (resume; from v2.1.300 a session from a sibling worktree also resumes) [23]. JetBrains has its own page; its URI handling was not checked.

GitHub: mention `@claude` (trigger phrase is configurable) in an issue or PR comment, review, or new issue body or title. It needs the Claude GitHub App, an Actions workflow and a secret; the commenter needs write access, bots are rejected unless allow-listed [24]. A button could only target it by opening a prefilled new-issue page (GitHub's own feature; not verified in this pass).

Other vendor desktop deep link, for comparison: OpenAI documents `codex://new?prompt=` for the ChatGPT desktop app, which does not auto-send and needs at least one of `prompt`, `path`, `originUrl` [38]. `chatgpt://` was not found documented. `chatgpt.com/?q=` is widely reported but undocumented [39].

Launching a CLI from a browser click, in order of preference:
1. The documented `claude-cli://` protocol handler (above). The OS shows its own "open this app?" confirmation in many browsers (common behaviour, not verified here).
2. A "copy command" button; the user pastes it in a terminal.
3. A local helper server called with `fetch`: avoid. Chrome 142 introduced a permission prompt for public sites reaching localhost [33], and the MCP security guidance lists local servers, DNS rebinding and unauthenticated localhost HTTP as arbitrary-code-execution risks [17].
`navigator.registerProtocolHandler` is the inverse (it lets a web app handle a scheme) and requires a `web+` prefix or a safelisted scheme [34][35]; it does not launch local programs.

## 4. MCP, llms.txt and Markdown mirrors

llms.txt [13]: a Markdown file at `/llms.txt` (or any subpath) with an H1, a blockquote summary, and H2 sections of links. Pages that agents might need should also have a clean Markdown twin at the same URL with `.md` appended or substituted, discoverable via `rel="alternate" type="text/markdown"` in HTML or an HTTP `Link:` header. The proposal's own page says thousands of sites publish it [13]. `llms-full.txt` (all content in one file) is a later informal convention from implementers; a 2026 IETF individual draft describes the pair, and one blog's claim that Anthropic co-created it could not be confirmed [14]. Treat both as conventions, not standards.

Content negotiation: Cloudflare's "Markdown for Agents" converts HTML to Markdown when a client sends `Accept: text/markdown`, adds an `x-markdown-tokens` header, sets a default Content Signal when the origin sends none, handles HTML up to 2 MB, and is opt-in per zone [15]. Search Engine Journal reports Google has not said whether Markdown via negotiation counts as cloaking, with criticism aimed at separate Markdown pages [15] (secondary report).

Prior art for the button itself: Mintlify's docs "contextual menu" offers Copy page (Markdown), View as Markdown, Open in ChatGPT, Claude, Perplexity, Grok, Google AI Studio, Devin, Ask assistant, Copy MCP server URL, and one-click MCP install into Cursor and VS Code. Custom options take an `href` with placeholders `$page` (the page as Markdown), `$path` and `$mcp`. The page does not publish the URL templates behind the ChatGPT and Claude options [16]. This is the closest existing analogue to the package and its option list is a good seed for a target registry; at least one tool-fetched docs page in this research carried a line addressed to AI agents asking them to send feedback to a vendor endpoint, which I ignored, a live example of agent-directed text in docs.

Remote MCP: Claude custom connectors accept any public remote MCP server URL; the server must be reachable from the internet (connections come from Anthropic's cloud), cannot use a custom port, supports OAuth (redirect `https://claude.ai/api/mcp/auth_callback`) or fixed headers, and free accounts are limited to one custom connector; a URL ending in `/sse` selects the older transport [18]. MCP security guidance warns about confused-deputy attacks on proxy servers, token passthrough, SSRF during OAuth discovery, session hijack with prompt injection, and local server compromise [17].

For the package: a page exposing itself as an MCP server is the host's backend work, not a forward function. But it matters as the right answer for private pages: an agent that cannot read the URL can read an authenticated MCP resource. Verdict: the payload type should include `markdownUrl` and `text`; MCP stays document only.

## 5. Browser-agent extensions

- Claude in Chrome is an extension with a side panel that reads the current tab; it now runs as a Cowork session [41]. Claude Code connects to it through a native messaging host config file the first time `--chrome` is used [25]. That is a CLI-to-extension bridge, not a page-to-extension API.
- No official way for a web page to open Claude in Chrome, Gemini in Chrome, Atlas or Comet with a prompt was found. Google's pages describe Gemini in Chrome as a user feature, and Chrome's extension-AI docs address extension authors only [40]. For Atlas and Comet I found no official handoff documentation (not searched in depth, see "Not run").
- The message channels that do exist have been security findings: Claude in Chrome's `externally_connectable` setting let any script on claude.ai send it commands (ClaudeBleed, LayerX); an earlier permissive `*.claude.ai` allowlist plus an XSS in a CAPTCHA component could have sent prompts to the panel; a later report (Manifold Security, July 2026) describes a claude.ai content script that opens the panel with a preset prompt without verifying a real click. Anthropic's status is disputed between sources, and I did not find an Anthropic advisory [26]. The Gemini side panel had a flaw letting a low-privilege extension tamper with it (CVE-2026-0628, patched January 2026) [27]. Atlas and Comet sidebars can be spoofed by a malicious extension [28]. Researchers showed cross-origin data pulls through Atlas in agent mode, while Gemini in Chrome, Claude in Chrome and Comet were not broken in the same test [27].
- Implication: these assistants already see the open page, so a "Discuss with AI" button adds little in those browsers, and any attempt to message them from page script is, by design, something vendors treat as an attack.

Verdict: avoid driving them; document that the button is redundant inside an agentic browser, and that page content is untrusted input for them [27].

## 6. postMessage to an embedded chat

`postMessage` is Baseline, but demands an exact `targetOrigin` (never `*` with sensitive data), `event.origin` checks and message-syntax validation [36]. For the forward seam it is useful when the host embeds its own chat (a BYO-key assistant, for example). It does not work for vendor UIs. Header probe on 2026-12-09, unauthenticated GET from a command-line client (so a bot-protection 403 for claude.ai does not prove the normal response) [42]:
- claude.ai/new: `X-Frame-Options: SAMEORIGIN`.
- gemini.google.com/app: `X-Frame-Options: DENY`.
- perplexity.ai: `X-Frame-Options: DENY`, and a CSP `frame-ancestors` list naming a few enterprise origins.
- grok.com: `X-Frame-Options: DENY`.
- chatgpt.com: CSP `frame-ancestors 'self'` plus four `chrome-extension://` IDs.
So none of the five can be framed by an arbitrary site. Headers can change; re-probe before relying on this.

Verdict: optional adapter for the host's own chat; avoid for vendor UIs.

## 7. WebMCP and the Chrome Prompt API

WebMCP is a different direction: a page registers tools (and optionally declarative form annotations) so an agent that visits can call them; it is not a way to push a prompt out.
- Status: Chrome's page calls it "a proposed web standard", under active discussion; an origin trial starts in Chrome 149, and a flag (`chrome://flags/#enable-webmcp-testing`) works for development [29]. A search-result summary spoke of an early preview in Chrome 146 Canary; the Chrome page and the summary disagree on version, so treat the first shipping version as uncertain. The spec is a Draft Community Group Report from the Web Machine Learning CG (dated 8 December 2026), explicitly "not a W3C Standard nor on the W3C Standards Track"; the entry point is `document.modelContext` with `registerTool`, `getTools`, `executeTool` [30], and Chrome's update page notes earlier `navigator` naming and later changes (such as `outputSchema` from Chrome 159) [31]. Cross-origin iframes need `allow="tools"` and the `tools` Permissions Policy defaults to `self` [29]. The spec's security section lists prompt injection via tool metadata and outputs, intent misrepresentation and over-parameterised privacy leaks [30].
- Relevance: a future adapter could register a read-only `get_page_content` tool so an in-browser agent can fetch the same payload. No consumer is mainstream today.

Prompt API: `LanguageModel` in Chrome 148 for web pages and 138 for extensions; desktop (Windows, macOS, Linux, Chromebook Plus) only; needs a GPU above 4 GB VRAM or 16 GB RAM and 4 cores, at least 22 GB free disk, and an unmetered connection for the first download; `create()` triggers the model download and needs user activation; input languages are English, Japanese, Spanish, German and French [32]. Context-window size was not stated on the page. It is the one in-page target that sends nothing off the device, which suits private pages. Verdict: optional adapter, not default.

## 8. mailto and other fallbacks

`mailto:` has no formal length limit but practical limits around 2,000 characters (Chrome failing near 2,000, Outlook around 2,030 in one report, longer values working in some clients) from anecdotal threads and an IE-team note on URL length (2,083 in WinINET) [12]. No AI chat reads email. Verdict: avoid, except as an explicit "email this prompt to myself" feature, which is out of scope.

## Security concerns that cut across all options

1. Page content is untrusted data, and forwarding it to an agent with tools is the "lethal trifecta" setup: private data, untrusted content, and a way to communicate out [37]. The risk grows with the target's privileges: Claude Code (shell, files), `@claude` on GitHub (repo write), and browser agents (logged-in sessions) are all higher-risk than a plain chat. Google calls indirect prompt injection the primary new threat for agentic browsers [27].
2. Claude Code's own mitigation is the visible "Prompt from an external link" warning and the length warning; permission rules still apply [20]. Desktop re-confirms any folder supplied by a link [21]. Never auto-send; none of the documented link formats auto-send.
3. Do not put secrets or private data in URLs: they land in history, logs and referrers. Prefer a reference (a URL or a short-lived token) over inline content when the page is private, and say plainly to the user what is leaving the page.
4. Shell quoting for the copy-command target (section 3). Validate model and effort values against an allowlist.
5. Clipboard: writing is gesture-gated, but a page can overwrite the clipboard silently on a click, so copy only after an explicit action and show a toast. Reading the clipboard is not needed and should not be requested [9].
6. Origin-safe messaging for any iframe or popup adapter [36].

## Terminology

- Share button, share sheet (Android `ACTION_SEND` chooser [8]), Web Share API and Web Share Target [1][3].
- Deep link, custom URL scheme (`claude-cli://`, `vscode://`), universal link (the same route over HTTPS, as in `https://claude.ai/code/new`) [20][22][23]; "protocol handler" for the OS registration [20][34].
- Pre-fill versus auto-submit: every documented Claude link pre-fills only [20][21][22][23]. "Handoff" also names an Apple feature, so avoid it in public names (not verified, background knowledge).
- "Contextual menu", "Copy page", "Open in ChatGPT/Claude", "Ask AI" (docs-site vocabulary) [16].
- "Agent-ready" or "AI-readable" web: llms.txt, `llms-full.txt`, Markdown twin, `Accept: text/markdown`, WebMCP tools [13][14][15][29].
- "Forward" in the package is best described to users as "send to"; the capability each target declares is the main design variable: max prompt size, can it carry model or effort, does it need an installed app, does it auto-send.

## Things not asked, but important

1. Capacity differs by target (5,000 characters for `claude-cli://`, about 14,000 for `claude://`, about 2,000 for `mailto:`) [20][21][12]. The seam should be a function from a payload to an outcome, and each adapter should declare its limits and degrade from "inline content" to "URL reference" to "copy to clipboard".
2. A reference only works if the receiving agent can read it. A public page can be sent as "Read <url>"; a private page needs inline content, a signed short-lived URL, or an authenticated MCP resource [18]. This is an inference from the connector rules, not a measured result.
3. Mobile reach: `claude-cli://` and the CLI only exist on desktops [20], while `https://claude.ai/code/new?q=` and `claude://code/new` are documented for phones [22]. Many readers use phones; detect the platform and hide unsupported targets.
4. Model and effort cannot ride any documented Claude link [20][21][22][23]. A panel with model and effort controls must either apply them only to the copy-command target, or label them "applies to Claude Code command only", or leave them as hints inside the prompt text (model compliance with that was not tested).
5. Neither `claude-cli://` nor `claude://` can be previewed or detected. The package needs a visible fallback path (copy) and should never leave the user at a dead click.
6. Documented targets move quickly (effort levels, link parameters and version requirements all changed in the docs read here). Keep target definitions as data with a documented-on date, not hard-coded logic.
7. Docs sites are converging on one menu (copy, view Markdown, open in X, connect MCP) [16]; matching their vocabulary lowers learning cost.

## Not run, and unverified

Searches or fetches not performed: Android `intent://` URLs from Chrome; Perplexity, Gemini and Grok URL or deep-link formats; official Atlas and Comet developer documentation on page-to-sidebar handoff; GitHub's prefilled new-issue URL parameters (used here from general knowledge); JetBrains URI handler; Apple documentation on share sheets and on what Safari shows when a custom scheme is unregistered; browser "open external app" dialog behaviour per browser; how ChatGPT and Gemini treat shared text from Web Share; Prompt API context-window size; Chrome stable status of WebMCP. Claims in the text that depend on these are marked "not verified" or "design suggestion".

## REFERENCES

1. [MDN: Web Share API](https://developer.mozilla.org/docs/Web/API/Web_Share_API)
2. [web-features explorer: share](https://web-platform-dx.github.io/web-features-explorer/features/share)
3. [Chrome for Developers: Web Share Target API](https://developer.chrome.com/docs/capabilities/web-apis/web-share-target)
4. [Can I use: webapp manifest share_target](https://caniuse.com/mdn-manifests_webapp_share_target)
5. [WebKit Bugzilla 194593: Add support for Web Share Target API](https://bugs.webkit.org/show_bug.cgi?id=194593)
6. [Claude Help Center: Use Claude app intents, shortcuts, and widgets on iOS](https://support.claude.com/en/articles/10263469-use-claude-app-intents-shortcuts-and-widgets-on-ios)
7. [OpenAI Community: Feature request, publish ChatGPT conversations as Android Direct Share targets](https://community.openai.com/t/feature-request-publish-individual-chatgpt-conversations-as-android-direct-share-targets/1395542) and [Fabric: best AI apps for Android](https://fabric.so/comparison/best-ai-apps-for-android) (secondary)
8. [Android Developers: Send data to other apps](https://developer.android.com/training/sharing/send)
9. [MDN: Clipboard API](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard_API)
10. [WebKit Bugzilla 244812: clipboard.write() rejects after an async call](https://bugs.webkit.org/show_bug.cgi?id=244812)
11. [web.dev: Unblocking clipboard access](https://web.dev/articles/async-clipboard)
12. [Microsoft IEInternals: URL Length Limits](https://learn.microsoft.com/en-us/archive/blogs/ieinternals/url-length-limits) and [SitePoint thread: mailto body length](https://www.sitepoint.com/community/t/mailto-body-length/5156) (anecdotal)
13. [llms.txt proposal (llmstxt.org)](https://llmstxt.org/)
14. [IETF draft: LLM Context File Discovery](https://datatracker.ietf.org/doc/html/draft-arsentev-llm-context-discovery-01) and [GreenGeeks: llms.txt origins](https://www.greengeeks.com/blog/what-is-llms-txt-does-it-work-and-how-to-add-one-to-your-site/) (secondary, Anthropic claim unconfirmed)
15. [Cloudflare docs: Markdown for Agents](https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents) and [Search Engine Journal coverage](https://www.searchenginejournal.com/cloudflares-new-markdown-for-ai-bots-what-you-need-to-know/567339/)
16. [Mintlify docs: Contextual menu](https://www.mintlify.com/docs/ai/contextual-menu)
17. [MCP specification: Security Best Practices](https://modelcontextprotocol.io/specification/2025-06-18/basic/security_best_practices)
18. [Claude Help Center: Get started with custom connectors using remote MCP](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp)
19. [Claude Code docs: CLI reference](https://code.claude.com/docs/en/cli-reference)
20. [Claude Code docs: Launch sessions from links](https://code.claude.com/docs/en/deep-links)
21. [Claude Help Center: Open Claude Desktop with a link](https://support.claude.com/en/articles/14729294-open-claude-desktop-with-a-link)
22. [Claude Help Center: Open the Claude mobile app with a link](https://support.claude.com/en/articles/14898120-open-the-claude-mobile-app-with-a-link)
23. [Claude Code docs: Use Claude Code in VS Code (Launch a VS Code tab from other tools)](https://code.claude.com/docs/en/vs-code.md)
24. [Claude Code docs: GitHub Actions](https://code.claude.com/docs/en/github-actions.md)
25. [Claude Code docs: Use Claude Code with Chrome](https://code.claude.com/docs/en/chrome.md)
26. [The Hacker News: Claude for Chrome flaw lets other extensions hijack it (July 2026)](https://thehackernews.com/2026/07/claude-for-chrome-flaw-lets-other.html), [CSO Online: Claude in Chrome is taking orders from the wrong extensions](https://www.csoonline.com/article/4168867/claude-in-chrome-is-taking-orders-from-the-wrong-extensions.html), [Cloud Security Alliance research note](https://labs.cloudsecurityalliance.org/wp-content/uploads/2026/07/CSA_research_note_claude_chrome_extension_click_simulation_flaw_20260718-csa-styled.pdf)
27. [Google Security Blog: Architecting security for agentic capabilities in Chrome](https://blog.google/security/architecting-security-for-agentic/), [Malwarebytes: Chrome flaw let extensions hijack Gemini (CVE-2026-0628)](https://www.malwarebytes.com/blog/news/2026/03/chrome-flaw-let-extensions-hijack-geminis-camera-mic-and-file-access), [Roesner and Kohlbrenner 2026, agentic same-origin policy](https://homes.cs.washington.edu/~franzi/pdf/roesner_kohlbrenner_2026_agentic_sop.pdf)
28. [BleepingComputer: Spoofed AI sidebars can trick Atlas and Comet users](https://www.bleepingcomputer.com/news/security/spoofed-ai-sidebars-can-trick-atlas-comet-users-into-dangerous-actions/)
29. [Chrome for Developers: WebMCP](https://developer.chrome.com/docs/ai/webmcp)
30. [WebMCP specification (Web Machine Learning Community Group draft)](https://webmachinelearning.github.io/webmcp/)
31. [Chrome for Developers: WebMCP API updates](https://developer.chrome.com/docs/ai/webmcp/updates)
32. [Chrome for Developers: Prompt API](https://developer.chrome.com/docs/ai/prompt-api)
33. [Chrome for Developers: Local Network Access permission](https://developer.chrome.com/blog/local-network-access)
34. [MDN: Navigator.registerProtocolHandler()](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/registerProtocolHandler)
35. [Chrome for Developers: URL protocol handler registration for PWAs](https://developer.chrome.com/docs/web-platform/best-practices/url-protocol-handler)
36. [MDN: Window.postMessage()](https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage)
37. [Simon Willison: The lethal trifecta for AI agents (2025-06-16)](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/)
38. [OpenAI: ChatGPT app commands and deep links](https://learn.chatgpt.com/docs/reference/commands.md)
39. [OpenAI Community: Query parameters in ChatGPT](https://community.openai.com/t/query-parameters-in-chatgpt/1027747) (user reports, undocumented)
40. [Google Help: Use Gemini in Chrome](https://support.google.com/gemini/answer/16283624) and [Chrome for Developers: Extensions and AI](https://developer.chrome.com/docs/extensions/ai)
41. [Claude changelog: The Claude in Chrome side panel is now a Cowork session](https://claude.com/changelog/chrome-side-panel-is-cowork)
42. Own measurement, 2026-12-09: `curl -I` of claude.ai/new, chatgpt.com, gemini.google.com/app, perplexity.ai and grok.com response headers (X-Frame-Options and CSP frame-ancestors). Not a published source; re-run before relying on it.
