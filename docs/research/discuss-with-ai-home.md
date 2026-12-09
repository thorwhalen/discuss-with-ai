# pkg-gate record — discuss-with-ai (2026-12-09)

verdict: build-new (study ask-ai-widget + @promptthis/core; Readability/turndown as optional extractors behind a seam)
home: this repository (public, MIT).
why: no fleet member owns "page -> prompt -> AI target" as a reusable widget. Closest npm package ask-ai-widget (MIT, 0 deps, 12 kB gz) covers renderers; v0.1.0, 1 maintainer; URL+param targets only: no function target, no Claude Code/model/effort, no CRUD, no storage seam, no source resolvers.
fleet:
- acture: not a home (command registry). Later at most an optional /acture subpath registering "discuss" as a command.
- zodal (@zodal/store-localstorage): compose. Core defines a structurally zodal-compatible store interface with built-in localStorage default; optional /zodal subpath adapts any zodal DataProvider.
- byok / acture-assistant: possible future in-page function target.
candidates: ask-ai-widget (study), @promptthis/core (study), ask-ai-button (avoid, React-only), docusaurus-plugin-copy-page-button (study UX), @mozilla/readability (optional peer, Apache-2.0), turndown (optional peer, MIT).
place: one package with subpath exports: `.` zero-dep core; /targets; /resolvers; /prompts; /element (Web Component); /react; /icon; /zodal, /readability, /turndown as optional peers.
names: discuss-with-ai free (npm+gh); share-with-ai free. Chosen: discuss-with-ai.
note: Gemini has no working prefill -> copy-then-open is a first-class target kind.
not checked: npm scope availability; live prefill behaviour (see research/01).
