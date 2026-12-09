/** Ajv validates every shipped target, prompt and button; emitted JSON files equal the exported objects. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { buttonChecker } from '../src/schema.js';
import { DEFAULT_LIMITS } from '../src/defaults.js';
import { TARGETS } from '../src/targets/index.js';
import { PROMPTS, SNIPPETS, withSnippets } from '../src/prompts/index.js';
import { BUTTON_SCHEMA, PROMPT_TEMPLATE_SCHEMA, SCHEMA_FILES, TARGET_SCHEMA } from '../src/schemas/index.js';
import { ICON_SVG, ICON_SVG_FILLED, iconSvg } from '../src/icon/index.js';
import { githubRaw, markdownAlternate } from '../src/resolvers/index.js';
import type { PageEnv, PageSource, TargetRecord } from '../src/types.js';

const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
const target = ajv.compile(TARGET_SCHEMA);
const prompt = ajv.compile(PROMPT_TEMPLATE_SCHEMA);
const button = ajv.compile(BUTTON_SCHEMA);

describe('targets', () => {
  it('ships twelve records in order, all valid', () => {
    expect(TARGETS.map((t) => t.id)).toEqual([
      'claude', 'claude-code', 'copy', 'claude-desktop', 'claude-code-desktop', 'claude-code-terminal',
      'claude-code-vscode', 'claude-code-command', 'chatgpt', 'grok', 'gemini', 'share',
    ]);
    for (const t of TARGETS) expect(target(t), `${t.id}: ${ajv.errorsText(target.errors)}`).toBe(true);
  });
  it('has unique ids, one {prompt} in templates, labels fitting a button name', () => {
    expect(new Set(TARGETS.map((t) => t.id)).size).toBe(TARGETS.length);
    for (const t of TARGETS) {
      if (t.template) expect(t.template.split('{prompt}').length - 1).toBe(1);
      expect(('With ' + t.label).length).toBeLessThanOrEqual(24);
    }
  });
  it('claims live-verified only for the five observed targets', () => {
    const live = TARGETS.filter((t) => t.status === 'live-verified').map((t) => t.id);
    expect(live).toEqual(['claude', 'claude-code', 'chatgpt', 'grok', 'gemini']);
  });
  it('rejects bad records', () => {
    const ok = TARGETS[0] as TargetRecord;
    expect(target({ ...ok, extra: 1 })).toBe(false);
    expect(target({ ...ok, template: 'https://x' })).toBe(false);
    expect(target({ ...ok, params: { model: { honored: 'yes' } } })).toBe(false);
    const { template: _t, ...noTemplate } = ok;
    expect(target(noTemplate)).toBe(false);
  });
});

describe('prompts', () => {
  it('are valid, with names of at most 16 characters', () => {
    for (const p of [...PROMPTS, ...SNIPPETS]) {
      expect(prompt(p), `${p.id}: ${ajv.errorsText(prompt.errors)}`).toBe(true);
      expect(p.name.length).toBeLessThanOrEqual(16);
    }
    expect(PROMPTS).toHaveLength(11);
    expect(SNIPPETS).toHaveLength(6);
  });
  it('withSnippets appends after a space', () => {
    expect(withSnippets('Read {source}.', ['concise', 'quote'])).toBe('Read {source}. Be concise. Quote the passages you rely on.');
    expect(() => withSnippets('x', ['nope'])).toThrow();
  });
});

describe('button schema', () => {
  const good = { id: 'a1', name: 'Summarize', target: 'claude', prompt: 'Read {source}.' };
  it('accepts valid buttons, extra fields included', () => {
    expect(button(good)).toBe(true);
    expect(button({ ...good, model: 'opus', effort: 'high', createdAt: '2026-12-09T10:00:00Z', future: 1 })).toBe(true);
  });
  it('rejects invalid buttons', () => {
    for (const bad of [
      { ...good, name: '' }, { ...good, name: 'x'.repeat(25) }, { ...good, name: 'a\nb' },
      { ...good, id: '-a' }, { ...good, target: 'Claude' }, { ...good, prompt: '' },
      { ...good, effort: 'High' }, { ...good, model: '!' },
    ]) expect(button(bad)).toBe(false);
  });
});

describe('buttonChecker() agrees with Ajv', () => {
  const good = { id: 'a1', name: 'Summarize', target: 'claude', prompt: 'Read {source}.' };
  const table: Array<[string, unknown]> = [
    ['valid', good],
    ['extra fields', { ...good, model: 'opus', effort: 'high', future: 1 }],
    ['astral name at the limit', { ...good, name: '\u{1F600}'.repeat(24) }],
    ['astral name over the limit', { ...good, name: '\u{1F600}'.repeat(25) }],
    ['missing prompt', { id: 'a', name: 'n', target: 'claude' }],
    ['empty name', { ...good, name: '' }],
    ['name with newline', { ...good, name: 'a\nb' }],
    ['id with leading dash', { ...good, id: '-a' }],
    ['target upper case', { ...good, target: 'Claude' }],
    ['prompt too long', { ...good, prompt: 'x'.repeat(2001) }],
    ['effort upper case', { ...good, effort: 'High' }],
    ['model with bad start', { ...good, model: '!x' }],
    ['name not a string', { ...good, name: 5 }],
    ['not an object', 'nope'],
    ['array', []],
  ];
  const checker = buttonChecker();
  it.each(table)('%s', (_label, input) => {
    expect(checker.safeParse(input).success).toBe(button(input));
  });
  it('Ajv enforces formats the checker leaves out', () => {
    expect(button({ ...good, createdAt: 'yesterday' })).toBe(false);
    expect(button({ ...good, createdAt: '2026-12-09T10:00:00Z' })).toBe(true);
  });
  it('is the schema the schemas entry exports, with a major-versioned id', () => {
    expect(BUTTON_SCHEMA).toBe(checker.jsonSchema);
    expect(BUTTON_SCHEMA.$id).toBe('https://cdn.jsdelivr.net/npm/discuss-with-ai@0/schemas/discussion-button.schema.json');
    for (const schema of Object.values(SCHEMA_FILES)) expect(schema.$id).toContain('discuss-with-ai@0/schemas/');
  });
  it('the prompt-template schema reads the default limits', () => {
    expect(PROMPT_TEMPLATE_SCHEMA.properties.name.maxLength).toBe(DEFAULT_LIMITS.maxNameLength);
    expect(PROMPT_TEMPLATE_SCHEMA.properties.template.maxLength).toBe(DEFAULT_LIMITS.maxPromptLength);
  });
});

describe('emitted files', () => {
  it('equal the exported objects', () => {
    for (const [file, schema] of Object.entries(SCHEMA_FILES)) {
      expect(JSON.parse(readFileSync(`schemas/${file}`, 'utf8'))).toEqual(schema);
    }
  });
});

describe('icon', () => {
  it('matches the asset files', () => {
    expect(ICON_SVG).toBe(readFileSync('assets/discuss-with-ai.svg', 'utf8').trim());
    expect(ICON_SVG_FILLED).toBe(readFileSync('assets/discuss-with-ai-filled.svg', 'utf8').trim());
    expect(iconSvg({ size: 16 })).toContain('width="16" height="16"');
    expect(iconSvg({ variant: 'filled' })).toBe(ICON_SVG_FILLED);
  });
});

describe('resolvers', () => {
  const base = (url: string): PageSource => ({ url, source: url, title: 't', visibility: 'unknown' });
  const env = (url: string, document?: Document): PageEnv =>
    ({ url, document, target: TARGETS[0] as TargetRecord, button: null });
  it('githubRaw rewrites blob URLs only', () => {
    const u = 'https://github.com/o/r/blob/main/docs/a.md?plain=1#L3';
    expect(githubRaw(env(u), base(u))).toMatchObject({
      source: 'https://raw.githubusercontent.com/o/r/main/docs/a.md', url: u,
    });
    const other = 'https://example.com/x';
    expect(githubRaw(env(other), base(other))).toEqual(base(other));
  });
  it('markdownAlternate resolves the twin against the page URL', () => {
    const doc = { querySelector: () => ({ getAttribute: () => '/post.md' }) } as unknown as Document;
    const u = 'https://example.com/post';
    expect((markdownAlternate(env(u, doc), base(u)) as PageSource).source).toBe('https://example.com/post.md');
    const none = { querySelector: () => null } as unknown as Document;
    expect(markdownAlternate(env(u, none), base(u))).toEqual(base(u));
    expect(markdownAlternate(env(u), base(u))).toEqual(base(u));
  });
});
