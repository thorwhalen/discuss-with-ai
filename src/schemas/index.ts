// SPDX-License-Identifier: MIT
/**
 * discuss-with-ai/schemas: hand-written JSON Schemas (draft 2020-12) of the three shipped
 * record types. `scripts/emit-schemas.mjs` writes them to `schemas/*.json`.
 */

import { DEFAULT_LIMITS } from '../defaults';
import { BUTTON_SCHEMA, SCHEMA_BASE } from '../schema';

const BASE = SCHEMA_BASE;
const DRAFT = 'https://json-schema.org/draft/2020-12/schema';

/** Schema of a `DiscussionButton` with the default limits: the core's own object, so there is one source of truth. */
export { BUTTON_SCHEMA };

/** Schema of a `TargetRecord` (a function target's `send` is not part of it). */
export const TARGET_SCHEMA = {
  $schema: DRAFT,
  $id: `${BASE}/target.schema.json`,
  title: 'Target',
  description: 'Where a prompt can be sent, how, what really arrives, and how that is known.',
  type: 'object',
  required: ['id', 'label', 'kind', 'arrival', 'status', 'verifiedOn'],
  additionalProperties: false,
  properties: {
    id: { type: 'string', pattern: '^[a-z][a-z0-9-]{0,31}$' },
    label: { type: 'string', minLength: 1, maxLength: 19 },
    kind: { enum: ['prefill-url', 'copy-then-open', 'copy-command', 'share', 'function'] },
    template: { type: 'string', pattern: '\\{prompt\\}' },
    openUrl: { type: 'string', format: 'uri', pattern: '^https?://' },
    arrival: { enum: ['prefill', 'confirm-dialog', 'paste', 'auto-send', 'unknown'] },
    params: {
      type: 'object',
      additionalProperties: {
        type: 'object',
        required: ['honored'],
        additionalProperties: false,
        properties: {
          honored: { enum: ['yes', 'app-only', 'no', 'unverified'] },
          name: { type: 'string', pattern: '^[A-Za-z][A-Za-z0-9_-]*$' },
          values: { type: 'array', items: { type: 'string' } },
          note: { type: 'string' },
        },
        if: { properties: { honored: { enum: ['yes', 'app-only'] } } },
        then: { required: ['name'] },
      },
    },
    maxPromptChars: { type: 'integer', minimum: 1 },
    maxUrlLength: { type: 'integer', minimum: 1 },
    platforms: { type: 'array', items: { enum: ['desktop', 'mobile'] }, uniqueItems: true },
    needsInstall: { type: 'boolean' },
    vendor: { type: 'string' },
    caveat: { type: 'string' },
    status: { enum: ['live-verified', 'documented', 'community', 'broken'] },
    verifiedOn: { type: 'string', format: 'date' },
    refs: { type: 'array', items: { type: 'string', format: 'uri' } },
  },
  allOf: [{ if: { properties: { kind: { enum: ['prefill-url', 'copy-command'] } } }, then: { required: ['template'] } }],
} as const;

/** Schema of a `PromptTemplate`. */
export const PROMPT_TEMPLATE_SCHEMA = {
  $schema: DRAFT,
  $id: `${BASE}/prompt-template.schema.json`,
  title: 'PromptTemplate',
  type: 'object',
  required: ['id', 'name', 'kind', 'template'],
  additionalProperties: false,
  properties: {
    id: { type: 'string', pattern: '^[a-z][a-z0-9-]{0,31}$' },
    name: { type: 'string', minLength: 1, maxLength: DEFAULT_LIMITS.maxNameLength },
    kind: { enum: ['prompt', 'snippet'] },
    template: { type: 'string', minLength: 1, maxLength: DEFAULT_LIMITS.maxPromptLength },
    description: { type: 'string' },
  },
} as const;

/** The three schemas by emitted file name (without directory). */
export const SCHEMA_FILES = {
  'discussion-button.schema.json': BUTTON_SCHEMA,
  'target.schema.json': TARGET_SCHEMA,
  'prompt-template.schema.json': PROMPT_TEMPLATE_SCHEMA,
} as const;
