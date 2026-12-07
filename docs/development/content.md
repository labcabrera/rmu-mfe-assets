# Content

This document describes how the translations and the images of rmu-mfe-assets are organized and how to add or change them. It is intended for developers of the project and of the frontends that use it.

## Translations

### Files

Every namespace is a pair of flat JSON files, `locales/<namespace>_en.json` and `locales/<namespace>_es.json`: one object, key to text, with the keys sorted. English and Spanish are the two languages, and English is the fallback.

| Namespace | Keyed by | Content | Loaded |
| --- | --- | --- | --- |
| `common` | Key | Texts used by the shell, the shared library, several micro frontends, an API or the data. | By the shell, when it starts. |
| `items` | Key | Names of items. | By the shell, when it starts. |
| `traits` | Key | Names of traits. | By the shell, when it starts. |
| `core`, `strategic`, `tactical`, `tactical-board`, `npcs`, `spells` | Key | Texts only that micro frontend uses. | By the micro frontend, when it mounts. |
| `tables` | English text | Texts of the critical, fumble and spell failure tables. | On demand, by the `useTableText` hook of the shared library. |
| `spell-names` | English name | Names of the spells and spell lists. | On demand, by `useSpellName`. |
| `spell-text/<list code>` | `description` and `level-<n>` | Descriptions of one spell list and of its spells. | On demand, by `useSpellText`, one list at a time. |
| `skill-text` | Skill id | Descriptions of the skills. | On demand, by `useSkillText`. |
| `style-ability-text` | Ability id | Texts of the fighting style abilities. | On demand, by rmu-mfe-core. |

The shell fetches `locales/<namespace>_<language>.json` under the base URL of the assets. A `t('key')` call looks in `common` first and then in `items`, `traits`, `core`, `strategic`, `tactical`, `npcs` and `spells`, skipping the ones not loaded yet. That is why a key can move from `common` to the namespace of a micro frontend without touching the code that reads it, and why a key may live in one namespace only. `tactical-board` is not in that list: rmu-mfe-tactical-board reads it by name.

In the namespaces keyed by English text (`tables`, `spell-names`, `spell-text/*`) the English file is an empty object on purpose. The English is the data itself, served by the APIs, and only the Spanish file has entries. A text with no entry is shown in English.

`skill-text` and `style-ability-text` are read by name and never through the fallback, so their keys, which are ids, may be equal to keys of other namespaces.

### Which namespace a key goes to

- `<mfe>_{en,es}.json` when only that micro frontend uses the key.
- `common_{en,es}.json` when the shell, the shared library, an API, several micro frontends or the database uses it. rmu-mfe-shell and rmu-mfe-items have no namespace of their own: their keys stay in `common`.

"Uses" is what `scripts/split-locales.mjs` can see in the sibling checkouts: the key as a string literal, or a template or concatenation that starts with a prefix of it. A plural suffix (`_one`, `_other`) counts as its base key. `scripts/data-keys.json` lists the keys the database holds as values, such as the id of a skill or a status, which any frontend may show: they stay in `common`.

### Adding or changing keys

1. Add the key to both files of the namespace, with its Spanish text.
2. Run `node scripts/check-locales.mjs --fix` to sort the files, then `make check`.
3. If the key is in the namespace of a micro frontend, run `make check-namespaces`. It fails when another project also uses the key.
4. Keys added to `common` that only one micro frontend uses can be moved later with `make split-locales`. `node scripts/split-locales.mjs`, with no option, prints what would move without writing.

A Spanish text equal to the English one is reported as a missing translation. When it is right (a proper noun, a code, a word spelt the same), add the key to its namespace in `scripts/check-locales-allowlist.json`. `make split-locales` moves the entries of that file with their keys.

`make data-keys` writes `scripts/data-keys.json` again from the local database. Run it after the catalogs of the database gain values that are shown translated.

### Texts keyed by English

| Text | File | After a change of the source |
| --- | --- | --- |
| Attack table texts | `locales/tables_es.json` | `make check-tables` lists the coverage per table and the orphans: entries whose English text no table has any more. |
| Spell names | `locales/spell-names_es.json` | `make check-spell-texts` reports coverage and orphans. |
| Spell descriptions | `locales/spell-text/<list code>_es.json` | `make check-spell-texts` also fails when the English of a translated list changed. `scripts/spell-text-hashes.json` records the English each list was translated from. |
| Skill descriptions | `locales/skill-text_{en,es}.json` | `make check-skill-texts` fails on a missing or orphan description and when the two languages differ in number of paragraphs. |

`scripts/check-spell-texts.mjs` takes three options after the source file: `--missing` lists the texts without translation, `--init` creates the empty files of the lists that have none, and `--update-hashes` records the current English of the translated lists, once the translation has been reviewed. `scripts/check-table-texts.mjs` also takes `--missing`.

The repository is public. Copyrighted text of the Rolemaster books must not be added to it.

## Images

### Folders

`images/<category>/<file>`: one folder per category, no subfolders. The categories are those of rmu-api-media, repeated in `scripts/build-manifest.mjs`: `actions`, `armor`, `avatars`, `backgrounds`, `cultures`, `doc`, `generic`, `icons`, `items`, `npcs`, `photos`, `professions`, `races`, `spells` and `weapons`. A folder with another name, or a subfolder, makes `make check` fail. A new category has to be added in both places.

The manifest lists files ending in `.png`, `.jpg`, `.jpeg` or `.webp`. Other files of a category folder are skipped by the manifest, but they are still copied to the container image and served.

Two folders are local only and ignored by git: `images/thumbs/`, which is generated, and `images/user-data/`, a leftover of the time uploads were stored here.

`images/constitution.md` is the style guide of the illustrations, written in Spanish. It is the reference when new artwork is produced.

### Paths are a contract

The APIs store image paths relative to this project, such as `images/races/<name>.png`, and the frontends hold some as literals. Renaming or deleting an image breaks both. `make check-code` finds the literals of the frontends that no longer have a file. Paths stored in the databases are not checked by any script.

### Adding images

1. Put the file in the folder of its category.
2. Run `make convert c=<category>`. It scales the PNG files larger than the size of the application (300 px, 100 px for `icons`) down in place, keeping the aspect ratio. Files that already fit are left alone, so the target can be run again at any time. With no `c` it converts `items`, `weapons` and `armor`. `node scripts/convert-images.mjs --check <category>` only lists what would change.
3. Run `make check`.
4. Run `make thumbs` to see the image in a local server, or build the container image again.

A source named `<name>-full.png` is kept and its scaled copy is written to `<name>.png`.

### Manifest and thumbnails

`make manifest` writes `images/manifest.json`: version, time of generation and one entry per image with `path`, `category`, `contentType`, `sizeBytes`, `width`, `height` and `sha256`. rmu-api-media reads it over HTTP to list the base images, so adding an image needs no change in that API.

`make thumbs` writes two WebP thumbnails per image of the manifest:

```text
images/thumbs/128/<category>/<name>.webp   avatars and selectors
images/thumbs/512/<category>/<name>.webp   cards and detail images
```

`<name>` is the file name without its extension. The image is scaled to fit inside the size and is never enlarged. A thumbnail newer than its source is not written again. The Makefile target also deletes the thumbnails whose source is gone.

The shared library builds these paths from the path of the original (`thumbPath`) and asks for the thumbnail first, then for the original. A deployment without thumbnails still shows the images.
