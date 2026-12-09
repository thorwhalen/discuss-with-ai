import { describe, expect, it } from 'vitest';
import { renderTemplate, templateVars } from '../src/template';

describe('renderTemplate', () => {
  it('replaces known names and leaves unknown ones', () => {
    expect(renderTemplate('Read {source} {nope}', { source: 'X' })).toBe('Read X {nope}');
  });
  it('is one pass: a value containing a placeholder is not expanded', () => {
    expect(renderTemplate('{title} / {text}', { title: 'a {text} b', text: 'T' })).toBe('a {text} b / T');
  });
  it('turns an escaped placeholder into a literal', () => {
    expect(renderTemplate('\\{source} {source}', { source: 'X' })).toBe('{source} X');
  });
  it('ignores braces that are not placeholders', () => {
    expect(renderTemplate('{"a": 1} {A} { x } {1}', { A: 'no' })).toBe('{"a": 1} {A} { x } {1}');
  });
  it('accepts names with digits, underscores and capitals after the first letter', () => {
    expect(renderTemplate('{a_1B}', { a_1B: 'ok' })).toBe('ok');
  });
  it('does not read inherited properties', () => {
    expect(renderTemplate('{constructor}', {})).toBe('{constructor}');
  });
  it('does not interpret $ patterns in values', () => {
    expect(renderTemplate('{a}', { a: "$& $1 $'" })).toBe("$& $1 $'");
  });
});

describe('templateVars', () => {
  it('lists distinct names in order and skips escaped ones', () => {
    expect(templateVars('{b} {a} {b} \\{c}')).toEqual(['b', 'a']);
  });
  it('is empty without placeholders', () => {
    expect(templateVars('plain')).toEqual([]);
  });
});
