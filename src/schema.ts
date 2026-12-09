/**
 * The JSON Schema of a discussion button (draft 2020-12) and a Zod-shaped checker that
 * interprets it: `type`, `required`, `minLength`, `maxLength` (code points) and `pattern`
 * (with the `u` flag) at the top level; `format` is ignored. The schema is the single source
 * of truth, so there is no second copy of the rules in code.
 */
import { limitsOf } from './defaults';
import { DiscussError } from './errors';
import type { DiscussionButton, Issue, Limits, RecordSchema } from './types';

/** The button schema as a plain object, with name and prompt lengths taken from `limits`. */
export function discussionButtonSchema(limits?: Partial<Limits>): Record<string, unknown> {
  const l = limitsOf({ limits });
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: 'https://cdn.jsdelivr.net/npm/discuss-with-ai/schemas/discussion-button.schema.json',
    title: 'DiscussionButton',
    description: 'A named discussion button: a target, a prompt template, and the model and effort wanted.',
    type: 'object',
    required: ['id', 'name', 'target', 'prompt'],
    additionalProperties: true,
    properties: {
      id: { type: 'string', pattern: '^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$' },
      name: { type: 'string', minLength: 1, maxLength: l.maxNameLength, pattern: '^[^\\n\\r\\t]*$' },
      target: { type: 'string', pattern: '^[a-z][a-z0-9-]{0,31}$' },
      prompt: { type: 'string', minLength: 1, maxLength: l.maxPromptLength },
      model: { type: 'string', pattern: '^[A-Za-z0-9][A-Za-z0-9._:\\[\\]-]{0,63}$' },
      effort: { type: 'string', pattern: '^[a-z][a-z0-9-]{0,23}$' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  };
}

/** The schema with the default limits. */
export const DISCUSSION_BUTTON_SCHEMA = discussionButtonSchema();

interface PropSchema {
  type?: string;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
}

function checkProp(value: unknown, s: PropSchema): string | undefined {
  if (s.type === 'string' && typeof value !== 'string') return 'must be a string';
  if (typeof value !== 'string') return undefined;
  const n = [...value].length;
  if (s.minLength !== undefined && n < s.minLength) return `must have at least ${s.minLength} characters`;
  if (s.maxLength !== undefined && n > s.maxLength) return `must have at most ${s.maxLength} characters`;
  if (s.pattern && !new RegExp(s.pattern, 'u').test(value)) return `must match ${s.pattern}`;
  return undefined;
}

/** A Zod-shaped checker (`jsonSchema`, `safeParse`, `parse`) for buttons; extra fields are kept. */
export function buttonSchema(limits?: Partial<Limits>): RecordSchema<DiscussionButton> {
  const jsonSchema = discussionButtonSchema(limits);
  const props = jsonSchema.properties as Record<string, PropSchema>;
  const required = jsonSchema.required as string[];
  const safeParse: RecordSchema<DiscussionButton>['safeParse'] = (input) => {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      return { success: false, error: { issues: [{ path: [], message: 'must be an object' }] } };
    }
    const rec = input as Record<string, unknown>;
    const issues: Issue[] = [];
    for (const key of required) if (rec[key] === undefined) issues.push({ path: [key], message: 'is required' });
    for (const [key, s] of Object.entries(props)) {
      const message = rec[key] === undefined ? undefined : checkProp(rec[key], s);
      if (message) issues.push({ path: [key], message });
    }
    return issues.length ? { success: false, error: { issues } } : { success: true, data: input as DiscussionButton };
  };
  return {
    jsonSchema,
    safeParse,
    parse(input) {
      const r = safeParse(input);
      if (r.success) return r.data;
      const { issues } = r.error;
      throw new DiscussError('invalid-button', issues.map((i) => `${i.path.join('.') || 'button'} ${i.message}`).join('; '), issues);
    },
  };
}
