# Targets

Generated from the target records by `scripts/emit-targets-md.mjs`. Do not edit by hand.

| id | label | kind | template / open | arrival | params | status | verified on | refs |
|---|---|---|---|---|---|---|---|---|
| `claude` | Claude AI | prefill-url | `https://claude.ai/new?q={prompt}` | prefill | model: no; effort: no | live-verified | 2026-12-09 | https://github.com/anthropics/claude-code/issues/8827 |
| `claude-code` | Claude Code | prefill-url | `https://claude.ai/code/new?q={prompt}` | prefill | model: app-only (`model`); effort: no | live-verified | 2026-12-09 | https://code.claude.com/docs/en/web-quickstart https://code.claude.com/docs/en/mobile |
| `copy` | Copy prompt | copy-then-open |  | paste |  | documented | 2026-12-09 |  |
| `claude-desktop` | Claude Desktop | prefill-url | `claude://claude.ai/new?q={prompt}` | prefill |  | documented | 2026-12-09 | https://support.claude.com/en/articles/14729294-open-claude-desktop-with-a-link |
| `claude-code-desktop` | Claude Code app | prefill-url | `claude://code/new?q={prompt}` | prefill | folder: yes (`folder`) | documented | 2026-12-09 | https://support.claude.com/en/articles/14729294-open-claude-desktop-with-a-link |
| `claude-code-terminal` | Claude Code CLI | prefill-url | `claude-cli://open?q={prompt}` | prefill | cwd: yes (`cwd`); repo: yes (`repo`) | documented | 2026-12-09 | https://code.claude.com/docs/en/deep-links |
| `claude-code-vscode` | Claude Code VS Code | prefill-url | `vscode://anthropic.claude-code/open?prompt={prompt}` | prefill |  | documented | 2026-12-09 | https://code.claude.com/docs/en/vs-code |
| `claude-code-command` | Claude Code command | copy-command | `claude{flags} {prompt}` | paste | model: yes (`model`); effort: yes (`effort`) | documented | 2026-12-09 | https://code.claude.com/docs/en/cli-reference |
| `chatgpt` | ChatGPT | prefill-url | `https://chatgpt.com/?q={prompt}` | prefill | temporary-chat: yes (`temporary-chat`); model: unverified | live-verified | 2026-12-09 | https://www.tenable.com/security/research/tra-2025-22 |
| `grok` | Grok | prefill-url | `https://grok.com/?q={prompt}` | confirm-dialog |  | live-verified | 2026-12-09 |  |
| `gemini` | Gemini | copy-then-open | open `https://gemini.google.com/app` | paste |  | live-verified | 2026-12-09 |  |
| `share` | Share | share |  | unknown |  | documented | 2026-12-09 | https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share |

- `claude-code`: Needs a plan with Claude Code. A cloud session may not be able to fetch this page.
- `claude-code-terminal`: Opens only after Claude Code has been used once in a terminal.
- `chatgpt`: ChatGPT may send the prompt at once if you are signed out.
