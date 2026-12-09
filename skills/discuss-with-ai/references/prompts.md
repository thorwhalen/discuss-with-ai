# Prompts

Source: `discuss-with-ai/prompts` (`PROMPTS`, `SNIPPETS`). Schema: `schemas/prompt-template.schema.json`. Names are at most 16 characters.

The default prompt of the fixed buttons asks the AI to read the page and say it is ready, so a person can ask their own question. It is not run through any model by the package.

| id | name | purpose |
|---|---|---|
| `ready` | Ready | read the page, confirm, wait for a question |
| `summarize` | Summarize | 5 bullets and a one-sentence takeaway |
| `takeaways` | Key takeaways | 5 to 7 takeaways |
| `explain` | Explain simply | for a newcomer, jargon defined |
| `critique` | Critique | thesis, evidence, weakest step |
| `steelman` | Steelman | strongest honest version, then the objection |
| `fact-check` | Fact-check | the most checkable claims |
| `quiz` | Quiz me | one question at a time |
| `actions` | Action items | checklist |
| `questions` | Questions to ask | ten good questions |
| `passage` | Explain passage | explains `{selection}`; needs a selection |

Snippets (`withSnippets(template, ids)` appends them after a space): `concise`, `clarify`, `quote`, `no-guess`, `reply-in-lang`, `no-tools`.

Template grammar: single braces, names `[a-z][A-Za-z0-9_]*`; standard names `{source}`, `{url}`, `{title}`, `{selection}`, `{text}`, `{lang}`; unknown names stay as written; `\{name}` is a literal; inserted values are never scanned again. `{text}` and `{selection}` always expand inside `<document>` and `<selection>` tags with the closing tag neutralised, and invisible characters are stripped from the final prompt.

Do not write "use model X" into a prompt to pick a model: it cannot change the model. Model and effort are button fields, sent only where the target honours them.
