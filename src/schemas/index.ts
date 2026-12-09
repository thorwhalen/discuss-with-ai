/**
 * discuss-with-ai/schemas: hand-written JSON Schemas (draft 2020-12) of the three shipped
 * record types. `scripts/emit-schemas.mjs` writes them to `schemas/*.json`.
 */

const BASE = 'https://cdn.jsdelivr.net/npm/discuss-with-ai/schemas';
const DRAFT = 'https://json-schema.org/draft/2020-12/schema';

/** Schema of a `DiscussionButton` with the default limits (name 24, prompt 2000). Extra fields are allowed. */
export const BUTTON_SCHEMA = {
  $schema: DRAFT,
  $id: `${BASE}/discussion-button.schema.json`,
  title: 'DiscussionButton',
  description: 'A named discussion button: a target, a prompt template, and the model and effort wanted.',
  type: 'object',
  required: ['id', 'name', 'target', 'prompt'],
  additionalProperties: true,
  properties: {
    id: { type: 'string', pattern: '^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$' },
    name: { type: 'string', minLength: 1, maxLength: 24, pattern: '^[^\\n\\r\\t]*$' },
    target: { type: 'string', pattern: '^[a-z][a-z0-9-]{0,31}$' },
    prompt: { type: 'string', minLength: 1, maxLength: 2000 },
    model: { type: 'string', pattern: '^[A-Za-z0-9][A-Za-z0-9._:\\[\\]-]{0,63}$' },
    effort: { type: 'string', pattern: '^[a-z][a-z0-9-]{0,23}$' },
    createdAt: { type: 'string', format: 'date-time' },
  },
} as const;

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
        required: ['honoured'],
        additionalProperties: false,
        properties: {
          honoured: { enum: ['yes', 'app-only', 'no', 'unverified'] },
          name: { type: 'string', pattern: '^[A-Za-z][A-Za-z0-9_-]*$' },
          values: { type: 'array', items: { type: 'string' } },
          note: { type: 'string' },
        },
        if: { properties: { honoured: { enum: ['yes', 'app-only'] } } },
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
    name: { type: 'string', minLength: 1, maxLength: 24 },
    kind: { enum: ['prompt', 'snippet'] },
    template: { type: 'string', minLength: 1, maxLength: 2000 },
    description: { type: 'string' },
  },
} as const;

/** The three schemas by emitted file name (without directory). */
export const SCHEMA_FILES = {
  'discussion-button.schema.json': BUTTON_SCHEMA,
  'target.schema.json': TARGET_SCHEMA,
  'prompt-template.schema.json': PROMPT_TEMPLATE_SCHEMA,
} as const;
