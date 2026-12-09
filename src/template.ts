// SPDX-License-Identifier: MIT
/**
 * Prompt templates: `{name}` placeholders, names `[a-z][A-Za-z0-9_]*`, rendered in one pass
 * so a value that contains `{text}` is never expanded. `\{name}` is a literal `{name}`.
 */

const PLACEHOLDER = /\\?\{([a-z][A-Za-z0-9_]*)\}/g;
const has = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

/**
 * Renders `template`; like `renderTemplate`, but calls `onUnknown` with each name that no
 * variable fills (that name stays as written).
 */
export function renderWith(
  template: string,
  vars: Readonly<Record<string, string>>,
  onUnknown?: (name: string) => void,
): string {
  return template.replace(PLACEHOLDER, (m: string, name: string) => {
    if (m[0] === '\\') return m.slice(1);
    if (has(vars, name)) return vars[name] as string;
    onUnknown?.(name);
    return m;
  });
}

/** Renders `template` in one pass: known names are replaced, unknown ones stay, `\{name}` loses its backslash. */
export function renderTemplate(template: string, vars: Readonly<Record<string, string>>): string {
  return renderWith(template, vars);
}

/** The distinct placeholder names a template uses, in order of first use; escaped ones are ignored. */
export function templateVars(template: string): string[] {
  const names: string[] = [];
  template.replace(PLACEHOLDER, (m: string, name: string) => {
    if (m[0] !== '\\' && !names.includes(name)) names.push(name);
    return m;
  });
  return names;
}
