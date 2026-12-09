/**
 * discuss-with-ai/prompts: the v1 library of ready-made prompts and appendable snippets.
 * Data only; `{source}`, `{selection}` and `{lang}` are filled by the core's `renderTemplate`.
 */
import type { PromptTemplate } from '../types.js';

/** Whole prompts, one per button. Names are at most 16 characters. */
export const PROMPTS: readonly PromptTemplate[] = [
  {
    id: 'ready',
    name: 'Ready',
    kind: 'prompt',
    template:
      'Read {source}. Then reply with one short sentence saying you are ready to discuss it, and wait for my question. Do not summarise it yet. If you cannot open it, say so and ask me to paste the text.',
    description: 'Open discussion: the default prompt.',
  },
  {
    id: 'summarize',
    name: 'Summarize',
    kind: 'prompt',
    template: 'Read {source}. Summarize it in 5 bullet points, then give a one-sentence takeaway.',
    description: 'Quick orientation.',
  },
  {
    id: 'takeaways',
    name: 'Key takeaways',
    kind: 'prompt',
    template:
      "Read {source}. List the 5 to 7 most important takeaways, one sentence each, and mark which are the author's opinion rather than evidence.",
    description: 'Long articles.',
  },
  {
    id: 'explain',
    name: 'Explain simply',
    kind: 'prompt',
    template:
      'Read {source}. Explain it to someone new to the topic: define jargon on first use, give one concrete example, and suggest 3 things to read next.',
    description: 'Dense pages.',
  },
  {
    id: 'critique',
    name: 'Critique',
    kind: 'prompt',
    template:
      'Read {source}. State its thesis, its strongest evidence, the weakest step in the argument, and what is missing.',
    description: 'Opinion and analysis.',
  },
  {
    id: 'steelman',
    name: 'Steelman',
    kind: 'prompt',
    template:
      'Read {source}. Give the strongest honest version of its argument, then the strongest objection to it.',
    description: 'A balanced view.',
  },
  {
    id: 'fact-check',
    name: 'Fact-check',
    kind: 'prompt',
    template:
      'Read {source}. Pick its 5 most checkable factual claims; for each, say whether you can verify it, with sources, and mark the rest as unverified.',
    description: 'News and claims (needs a target that can search).',
  },
  {
    id: 'quiz',
    name: 'Quiz me',
    kind: 'prompt',
    template:
      'Read {source}. Quiz me on it: one question at a time, wait for my answer, correct me, then ask the next, getting harder.',
    description: 'Study.',
  },
  {
    id: 'actions',
    name: 'Action items',
    kind: 'prompt',
    template:
      'Read {source}. List the action items as a checklist (who, what, by when if stated), quoting the sentence each comes from.',
    description: 'Notes and specs.',
  },
  {
    id: 'questions',
    name: 'Questions to ask',
    kind: 'prompt',
    template:
      'Read {source}. List 10 good questions to ask the author or myself about it, from basic to probing.',
    description: 'Preparing a discussion.',
  },
  {
    id: 'passage',
    name: 'Explain passage',
    kind: 'prompt',
    template: 'In {source}, explain this passage:\n{selection}',
    description: 'Only when text is selected.',
  },
];

/** Sentences appended to a prompt after a space. */
export const SNIPPETS: readonly PromptTemplate[] = [
  { id: 'concise', name: 'Concise', kind: 'snippet', template: 'Be concise.' },
  {
    id: 'clarify',
    name: 'Clarify first',
    kind: 'snippet',
    template: 'Before answering, ask me up to 3 clarifying questions.',
  },
  { id: 'quote', name: 'Quote sources', kind: 'snippet', template: 'Quote the passages you rely on.' },
  {
    id: 'no-guess',
    name: "Don't guess",
    kind: 'snippet',
    template: 'If the page does not say, tell me; do not guess.',
  },
  { id: 'reply-in-lang', name: 'Reply in lang', kind: 'snippet', template: 'Reply in {lang}.' },
  {
    id: 'no-tools',
    name: 'No tools',
    kind: 'snippet',
    template: 'Do not use connected tools or connectors for this.',
    description: 'For readers whose AI has write-capable connectors.',
  },
];

/**
 * Append snippets to a prompt template, each after a single space.
 * @param template the base template
 * @param snippets snippet records, or their ids (looked up in `SNIPPETS`)
 * @throws Error when an id names no snippet
 */
export function withSnippets(
  template: string,
  snippets: ReadonlyArray<PromptTemplate | string>,
): string {
  const texts = snippets.map((s) => {
    if (typeof s !== 'string') return s.template;
    const found = SNIPPETS.find((x) => x.id === s);
    if (!found) throw new Error(`Unknown snippet: ${s}`);
    return found.template;
  });
  return [template, ...texts].join(' ');
}
