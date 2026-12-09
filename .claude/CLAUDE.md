# discuss-with-ai dev map

- The binding design is [docs/design.md](../docs/design.md): exports map, records and JSON Schemas, seam table, test plan, v1 scope. The element's look is [DESIGN.md](../DESIGN.md).
- Research behind it: `docs/research/`. Icons: `assets/`.
- Skills: `skills/discuss-with-ai/` ships to users (also reachable as `.claude/skills/discuss-with-ai`); `.claude/skills/discuss-with-ai-dev/` is for agents working on this repo (targets, live checks, size budget, smoke).
- Source: `src/*.ts` core (no imports outside the package), `src/targets|resolvers|prompts|schemas|icon` data entries, `src/element` + `src/auto.ts` the custom element, `src/global.ts` the IIFE.
- Every module starts with a doc comment. Public repo: no private paths, hosts or app names in code, docs, issues or commits.
- Commands: `npm run build`, `npm test`, `npm run typecheck`, `npm run size`, `npm run smoke`.
