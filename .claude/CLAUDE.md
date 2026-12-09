Five seams, each one keyword argument with a working default: (1) source resolver (default: current page URL), (2) targets (default: Claude AI, Claude Code, Copy prompt), (3) prompt templates (default prompt in `src/defaults.ts`), (4) store (default: localStorage), (5) browser effects `env` (default: real `window`).
Core = `prepare` (pure: page + button -> plan) then `deliver` (the one effect); the plan is data. Zero runtime dependencies, ESM plus one IIFE.
Built surfaces: none yet (scaffold: only `src/types.ts` is real; every other `src/**/index.ts`, `src/auto.ts`, `src/global.ts` is an `export {}` placeholder to replace).

# discuss-with-ai dev map

- The binding design is [docs/design.md](../docs/design.md): exports map, records and JSON Schemas, seam table, test plan, v1 scope and work packages A to D.
- Research behind it: `docs/research/`. Icons: `assets/`. Shipped skill: `skills/discuss-with-ai/`.
- Every module starts with a doc comment. Public repo: no private paths, hosts or app names in code, docs, issues or commits.
- Commands: `npm run build`, `npm test`, `npm run typecheck`, `npm run smoke`, `npm run size`.
