# Architecture

This document describes how rmu-mfe-assets is built: its architectural style, components, technology and dependencies. It is intended for developers and architects working on or reviewing the project.

## Overview

rmu-mfe-assets holds the static files the web application of RMU Engine shares: the base images of the game (races, professions, items, weapons, icons and so on) and the translation files of every micro frontend, in English and Spanish. It also holds the scripts that check those files and derive others from them.

It is not an application. It has no bundle, no pages and no code that runs in the browser. Despite its name it is not a Module Federation remote: the shell does not load it as a module, the frontends only fetch its files.

## Architectural style

The project is a static file tree served over HTTP. Two folders are served:

- `images/<category>/` has one folder per image category, with no subfolders.
- `locales/` has one pair of JSON files per translation namespace, `<namespace>_en.json` and `<namespace>_es.json`, and the folder `locales/spell-text/` with one pair per spell list.

File names carry no content hash and no version. A file is addressed by its path, and the paths are part of the contract with the frontends and with the data of the APIs, which store image paths such as `images/races/<name>.png`.

Two kinds of file are generated and not versioned: `images/manifest.json`, the list of base images, and the WebP thumbnails under `images/thumbs/`. They are written when the container image is built, before the local server starts and before an upload to S3.

The scripts of `scripts/` are plain Node.js programs with no shared code, wrapped by the Makefile. Only the two that scale images need a dependency, `sharp`. Some checks read other projects: the sources of the sibling checkouts of the workspace, the tables of rmu-api-attack-tables, or the MongoDB of the local stack.

## Context

![C4 context](../diagrams/c4-context.svg)

Source: [c4-context.puml](../diagrams/c4-context.puml). The frontends load translations, images and thumbnails from the browser, through the gateway of rmu-platform. rmu-api-media reads the manifest inside the container network to list the base images. The checks read the workspace checkouts and the local database. Nothing in this project calls another service at run time.

## Components

![C4 components](../diagrams/c4-component.svg)

Source: [c4-component.puml](../diagrams/c4-component.puml).

| Component | Responsibility |
| --- | --- |
| Base images | `images/<category>/`: the PNG and JPEG files of the application, one folder per category. |
| Locales | `locales/<namespace>_{en,es}.json` and `locales/spell-text/<list code>_{en,es}.json`. |
| Manifest builder | `scripts/build-manifest.mjs`: writes `images/manifest.json` with the path, category, type, size, dimensions and SHA-256 of every base image, and checks the folders. |
| Thumbnail builder | `scripts/build-thumbs.mjs`: writes a 128 px and a 512 px WebP thumbnail of every image of the manifest. |
| Image converter | `scripts/convert-images.mjs`: scales new images down, in place, to the size the application uses. |
| Locale checks | `scripts/check-locales.mjs` and `scripts/split-locales.mjs`: language pairs, key order, untranslated texts and which namespace a key belongs to. |
| Text coverage checks | `scripts/check-table-texts.mjs`, `check-spell-texts.mjs` and `check-skill-texts.mjs`: translations of the attack table texts, the spells and the skills, against their source. |
| Image reference check | `scripts/check-code-refs.mjs`: every image path written in the frontends exists. |
| Static server | nginx in the container image (`docker/nginx.conf`); `local-start.py` for local development. |

## Technology stack

| Technology | Version | Purpose |
| --- | --- | --- |
| JSON | - | Translation files and the image manifest. |
| PNG, JPEG | - | Base images. |
| WebP | - | Generated thumbnails. |
| Node.js | 24 | Runtime of the scripts and of the build stage of the image. |
| npm | - | Installs `sharp`, the only dependency. |
| sharp | 0.35 | Scales images and writes the thumbnails. |
| GNU Make | - | Entry point of every task. |
| nginx | 1.27 | Serves the files in the container image. |
| Python | 3 | `http.server` for local development. |
| mongosh | - | Reads the local MongoDB for three checks. It runs inside the `rmu-mongo` container. |
| AWS CLI | - | Upload to S3 and CloudFront invalidation, for the `deploy-aws` target. |

## External dependencies

| Dependency | Type | Purpose | Reference |
| --- | --- | --- | --- |
| rmu-mfe-shell and the remotes | Consumers | Load the translations, the images and the thumbnails. | [Content](../development/content.md) |
| rmu-react-shared-lib | Consumer | Builds the URLs of images and thumbnails and holds the hooks that read the text namespaces. | [Content](../development/content.md) |
| rmu-api-media | Consumer | Reads `images/manifest.json` to list the base images. Defines the image categories. | [Content](../development/content.md) |
| rmu-platform | Operations | Gateway route `/mfe/assets/`, Compose service and the script that runs mongosh. | [Deployment](../deployment/deployment.md) |
| Workspace checkouts | Input of checks | Sources of the frontends, the shared library and the APIs. | [Testing](../development/testing.md) |
| rmu-api-attack-tables | Input of checks | The attack tables whose texts are translated. | [Testing](../development/testing.md) |
| Local MongoDB | Input of checks | English texts of the spells, ids of the skills and values that are locale keys. | [Testing](../development/testing.md) |

## Related decisions

How the frontends of RMU Engine are split and served is described in `docs/architecture/frontends.adoc` of rmu-platform. The project has no architectural decision records of its own under `docs/adr/`.
