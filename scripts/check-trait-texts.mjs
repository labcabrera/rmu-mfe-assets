#!/usr/bin/env node
// Every system talent and flaw has its name in locales/traits_{en,es}.json and its Spanish description in
// locales/trait-text_es.json, and none is left of a trait that no longer exists. `make check-trait-texts` writes the ids
// from the local Mongo. Usage: node scripts/check-trait-texts.mjs <file with one trait id per line>
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), '..', 'locales');
const idsFile = process.argv[2];
const ids = idsFile && existsSync(idsFile) ? readFileSync(idsFile, 'utf8').split('\n').filter(Boolean) : [];
if (!ids.length) {
  console.error('No trait ids: run `make check-trait-texts` (needs the local stack)');
  process.exit(2);
}

const problems = ['traits_en', 'traits_es', 'trait-text_es'].flatMap((file) => {
  const texts = JSON.parse(readFileSync(join(LOCALES, `${file}.json`), 'utf8'));
  return [
    ...ids.filter((id) => !texts[id]).map((id) => `${file}: ${id} is missing`),
    ...Object.keys(texts)
      .filter((id) => !ids.includes(id))
      .map((id) => `${file}: ${id} is not a system trait`),
  ];
});
problems.forEach((problem) => console.log(problem));
console.log(problems.length ? `${problems.length} problems` : `trait-text: ${ids.length} traits ok`);
process.exit(problems.length ? 1 : 0);
