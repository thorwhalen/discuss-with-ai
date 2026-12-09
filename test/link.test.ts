import { describe, expect, it } from 'vitest';
import { DEFAULT_LIMITS, DEFAULT_PROMPT } from '../src/defaults';
import { assertSafeUrl, buildCommand, buildUrl, overLimit, shellQuote } from '../src/link';
import { CLAUDE_TARGET } from '../src/targets-core';

const PROMPT = DEFAULT_PROMPT.replace('{source}', 'https://example.com/post');

describe('buildUrl', () => {
  it('produces the golden Claude link', () => {
    expect(buildUrl(CLAUDE_TARGET.template!, PROMPT, [])).toBe(
      'https://claude.ai/new?q=Read%20https%3A%2F%2Fexample.com%2Fpost.%20Then%20reply%20with%20one%20short%20sentence%20saying%20you%20are%20ready%20to%20discuss%20it%2C%20and%20wait%20for%20my%20question.%20Do%20not%20summarise%20it%20yet.%20If%20you%20cannot%20open%20it%2C%20say%20so%20and%20ask%20me%20to%20paste%20the%20text.',
    );
  });
  it('writes spaces as %20, never +', () => {
    expect(buildUrl('https://x.test/?q={prompt}', 'a b+c', [])).toBe('https://x.test/?q=a%20b%2Bc');
  });
  it('appends options in the given order with & or ?', () => {
    expect(buildUrl('https://x.test/?q={prompt}', 'p', [['model', 'o 1'], ['effort', 'h']])).toBe(
      'https://x.test/?q=p&model=o%201&effort=h',
    );
    expect(buildUrl('claude-cli://open{prompt}', 'p', [['cwd', '/a']])).toBe('claude-cli://openp?cwd=%2Fa');
  });
  it('does not interpret $ in the prompt', () => {
    expect(buildUrl('https://x.test/?q={prompt}', '$&', [])).toBe('https://x.test/?q=%24%26');
  });
  it.each(['javascript:{prompt}', 'data:text/html,{prompt}', 'vbscript:{prompt}', 'blob:{prompt}', 'file:///{prompt}', 'about:{prompt}'])(
    'refuses %s',
    (t) => {
      expect(() => buildUrl(t, 'x', [])).toThrow(expect.objectContaining({ code: 'unsafe-url' }));
    },
  );
  it('refuses an unparseable URL', () => {
    expect(() => buildUrl('not a url {prompt}', 'x', [])).toThrow(expect.objectContaining({ code: 'unsafe-url' }));
  });
  it('allows custom schemes', () => {
    expect(() => assertSafeUrl('vscode://anthropic.claude-code/open?prompt=x')).not.toThrow();
  });
});

describe('shellQuote', () => {
  it("quotes an apostrophe as '\\''", () => {
    expect(shellQuote("it's")).toBe("'it'\\''s'");
  });
  it('puts a space first when the text starts with a dash', () => {
    expect(shellQuote('--help')).toBe("' --help'");
  });
  it('keeps newlines and $ inside single quotes', () => {
    expect(shellQuote('a\n$(x)`y`')).toBe("'a\n$(x)`y`'");
  });
});

describe('buildCommand', () => {
  it('produces the golden command', () => {
    expect(buildCommand('claude{flags} {prompt}', PROMPT, [['model', 'opus'], ['effort', 'high']])).toBe(
      `claude --model 'opus' --effort 'high' '${PROMPT}'`,
    );
  });
  it('works without options and does not re-expand placeholders found in values', () => {
    expect(buildCommand('claude{flags} {prompt}', '{flags} {prompt}', [])).toBe("claude '{flags} {prompt}'");
    expect(buildCommand('claude{flags} {prompt}', 'p', [['a', '{prompt}']])).toBe("claude --a '{prompt}' 'p'");
  });
});

describe('overLimit', () => {
  const long = 'x'.repeat(2100);
  it('limits http URLs by length', () => {
    expect(overLimit(CLAUDE_TARGET, 'https://a/' + long, 'p', DEFAULT_LIMITS)).toBe(true);
    expect(overLimit(CLAUDE_TARGET, 'https://a/' + 'x'.repeat(100), 'p', DEFAULT_LIMITS)).toBe(false);
  });
  it('lets the target override the URL limit', () => {
    expect(overLimit({ ...CLAUDE_TARGET, maxUrlLength: 5000 }, 'https://a/' + long, 'p', DEFAULT_LIMITS)).toBe(false);
    expect(overLimit({ ...CLAUDE_TARGET, maxUrlLength: 20 }, 'https://a/' + 'x'.repeat(30), 'p', DEFAULT_LIMITS)).toBe(true);
  });
  it('limits custom schemes by prompt characters only', () => {
    const t = { ...CLAUDE_TARGET, maxPromptChars: 5 };
    expect(overLimit(t, 'claude://' + long, 'abcde', DEFAULT_LIMITS)).toBe(false);
    expect(overLimit(t, 'claude://x', 'abcdef', DEFAULT_LIMITS)).toBe(true);
  });
  it('counts prompt characters as code points', () => {
    expect(overLimit({ ...CLAUDE_TARGET, maxPromptChars: 2 }, 'claude://x', '😀😀', DEFAULT_LIMITS)).toBe(false);
  });
});
