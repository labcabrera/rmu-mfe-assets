# Testing

This document describes how rmu-mfe-assets is verified and how to run its checks. It is intended for developers working on the project.

## Strategy

The project has no code to unit test and no test framework. What is verified is the content: that the image folders are well formed, that the two languages have the same keys, that translations exist and are not stale, and that the frontends do not point to files that are missing.

Every check is a script of `scripts/` behind a Makefile target, and exits with an error when it finds a problem. They need different things around them: some run on this checkout alone, some read the sibling checkouts of the workspace, and some read the MongoDB of the local stack of rmu-platform.

The checks are run by hand. The repository has no CI workflow and no git hooks.

## Test types

| Type | Scope | Location | Tooling |
| --- | --- | --- | --- |
| Image folders | Every folder is a known category with no subfolders, and every image can be read | `images/` | `scripts/build-manifest.mjs --check` |
| Locale pairs | Same keys in both languages, sorted keys, no Spanish text equal to the English one, a key in one namespace only | `locales/` | `scripts/check-locales.mjs` |
| Namespace split | A key of a micro frontend namespace is used by that micro frontend only | `locales/`, sibling checkouts | `scripts/split-locales.mjs --check` |
| Image references | Literal image paths of the frontends and the shared library exist | `images/`, sibling checkouts | `scripts/check-code-refs.mjs` |
| Table text coverage | Translations of the critical, fumble and spell failure texts, and their orphans | `locales/tables_es.json`, rmu-api-attack-tables | `scripts/check-table-texts.mjs` |
| Spell text coverage | Translations of spell names and descriptions, orphans and outdated lists | `locales/spell-names_es.json`, `locales/spell-text/`, local MongoDB | `scripts/check-spell-texts.mjs` |
| Skill text coverage | A description per system skill in both languages, with the same paragraphs | `locales/skill-text_*.json`, local MongoDB | `scripts/check-skill-texts.mjs` |
| Unit | Not applicable. The project has no application code. | - | - |

## Running the tests

| Command | What it runs | Needs |
| --- | --- | --- |
| `make check` | Image folders and locale pairs. | Node.js. |
| `make check-namespaces` | Namespace split. | The other `rmu-mfe-*`, `rmu-api-*` and `rmu-react-shared-lib` checkouts next to this one. |
| `make check-code` | Image references. | The `rmu-mfe-*` and `rmu-react-shared-lib` checkouts. |
| `make check-tables` | Table text coverage. | The `rmu-api-attack-tables` checkout. |
| `make check-spell-texts` | Spell text coverage. It runs `make spell-source` first. | The local stack of rmu-platform, with the spells imported. |
| `make check-skill-texts` | Skill text coverage. | The local stack of rmu-platform. |
| `node scripts/convert-images.mjs --check <category>` | Lists the images that are larger than the size of the application. | `npm ci`. |

None of these commands changes a versioned file. The two that read MongoDB write temporary files: `/tmp/rmu-spell-source.jsonl` and `/tmp/rmu-skill-ids.txt`.

What each check reports:

- `make check` prints one line per problem and the number of problems. Keys that are both in `common` and in `items` or `traits` are listed as a warning and do not fail it: `common` wins and the other copy is never read.
- `make check-namespaces` prints the key, its namespace and the other projects that use it. The fix is to move the key to `common`.
- `make check-code` skips paths built at run time, comment lines, tests and stories.
- `make check-tables` prints the coverage of each table. Only orphans make it fail: a text without translation does not.
- `make check-spell-texts` prints the coverage of names and descriptions. It fails on orphans, on a list without files and on a list whose English changed since it was translated. A missing translation does not fail it.

The targets that write files are not checks: `convert`, `manifest`, `thumbs`, `split-locales`, `data-keys` and `node scripts/check-locales.mjs --fix`. See [Content](content.md).

## Test data

The checks have no fixtures. Their reference data is live:

| Data | Source |
| --- | --- |
| Which project uses a key | The sources of the sibling checkouts, as they are on disk, on whatever branch they are. |
| Keys the database holds as values | `scripts/data-keys.json`, versioned, written by `make data-keys` from the local MongoDB. |
| English of the attack table texts | `tables/` of the rmu-api-attack-tables checkout. |
| English of the spells, ids of the skills | The `rmu-spells` and `rmu-core` databases of the local MongoDB. |
| English each spell list was translated from | `scripts/spell-text-hashes.json`, versioned. |

A result therefore depends on the state of the other checkouts and of the local database, not only on this repository.

## Quality criteria

A change is ready when `make check` and `make check-namespaces` end without errors. Before building an image for other environments, `make check-code` should also pass. The coverage checks are run after the source they compare against changes: new or corrected tables, spells or skills.

No pipeline enforces these criteria. The container image build runs none of the checks: it only fails when an image folder is not a category, an image cannot be read or a thumbnail cannot be written.
