# AGENTS.md

discuss-with-ai: a "Discuss with AI" button for any web page (npm package, zero runtime dependencies).

- Using it in a page or app: read `skills/discuss-with-ai/SKILL.md`. Records have JSON Schemas in `schemas/`; examples in `examples/`.
- Working on this repo: read [docs/design.md](docs/design.md) (binding; types in `src/types.ts`), the dev map `.claude/CLAUDE.md`, and the dev skill `.claude/skills/discuss-with-ai-dev/SKILL.md`.
- Hard rules: no runtime dependency in the core; no target may auto-send; page text only inside delimiting tags; size ceilings (core 8.5 kB, element 9 kB, IIFE 20 kB gzip) enforced by `npm run size`; public repo, so no private names.
- Before committing: `npm run typecheck && npm test && npm run build && npm run size && npm run smoke`.
