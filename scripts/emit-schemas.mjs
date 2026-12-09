// Writes schemas/*.json from the built discuss-with-ai/schemas entry (run after tsup).
import { mkdirSync, writeFileSync } from 'node:fs';
import { SCHEMA_FILES } from '../dist/schemas/index.js';

mkdirSync('schemas', { recursive: true });
for (const [file, schema] of Object.entries(SCHEMA_FILES)) {
  writeFileSync(`schemas/${file}`, JSON.stringify(schema, null, 2) + '\n');
}
console.log(`emitted ${Object.keys(SCHEMA_FILES).length} schemas`);
