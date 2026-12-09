# Live prefill check, 2026-12-09

Method: the user's real Chrome (Claude in Chrome), a new tab, prompt `Reply with only the word READY.` URL-encoded, wait about 4 s, then screenshot. Send was never clicked by me. Nothing auto-submitted anywhere.

| URL | signed-in? | prefilled? | auto-sent? | params honoured | notes |
|---|---|---|---|---|---|
| claude.ai/new?q= | yes | yes, text in composer | no | n/a | A warning banner appears above the composer ("use caution before running this prompt"). The URL is rewritten to /new, so the query is consumed. This confirms the 2026-12-05 report: fills, does not send. |
| claude.ai/new?q=&model=claude-opus-4-1 | yes | yes | no | model: no visible change | Picker still showed the default (Opus 5.5 High). The param was ignored, or the id is no longer valid. Not tested with a current id. |
| claude.ai/code/new?q= | yes | yes, in the Claude Code composer | no | n/a | Same warning banner. URL becomes /code/new. Environment and branch pickers stay at their defaults. |
| claude.ai/code?q= | yes | yes | no | n/a | Same as above. URL becomes /code. |
| chatgpt.com/?q= | yes | yes | no | n/a | Fills the composer. Query is stripped from the URL. |
| chatgpt.com/?q=&model=gpt-5 | yes | yes | no | model: not verified | The model is not visibly shown in the composer UI, so I cannot say it was honoured. The greeting changed, which is not evidence. |
| chatgpt.com/?q=&temporary-chat=true | yes | yes | no | temporary-chat: yes | The page shows the "Temporary chat" view. The param is retained in the URL. |
| gemini.google.com/app?q= | yes | no | no | n/a | The composer is empty. The q param is ignored. |
| aistudio.google.com/prompts/new_chat?prompt= | yes | probably (not confirmed) | no | n/a | A "Welcome to AI Studio" terms dialog blocks the page. I did not accept it. A chip in the bottom composer looked like the prompt, but it was too blurred to read. |
| grok.com/?q= | yes | yes, shown in a confirmation dialog | no | n/a | A "Send this message? The link you opened pre-filled this message. Grok will only receive it if you send it." dialog appears, with Cancel and Send. I clicked Cancel. This is a deliberate guard against link-driven sends. |
| perplexity.ai/search?q= | not reached | not reached | not reached | n/a | Redirected to /search/new?q=, then stopped at a Cloudflare "Performing security verification" challenge. Not bypassed. Result unknown. |
| copilot.microsoft.com/?q= | no (signed-out marketing page) | no | no | n/a | Redirects to copilot.com, a "Sign into Copilot" landing page. The q param is carried in the URL but there is no composer. |
| chat.mistral.ai/chat?q= | no (signed-out) | yes (behind the modal) | no | n/a | Redirects to /work?q=. A "Vibe Terms of Service" modal blocks the page. I did not accept it. The prompt text is visible in the composer behind the modal. |

`claude://` custom-scheme links: not opened, as instructed. Registration was not tested.

Summary: claude.ai (chat and Code) and ChatGPT prefill without sending, and none auto-sent. Grok asks for confirmation. Gemini ignores `q`. Perplexity, Copilot, Mistral and AI Studio were blocked by a bot check, sign-in or terms prompt, so their results are partial. No model param was verifiably honoured, except ChatGPT `temporary-chat`.
