# rmu-mfe-assets

Static images and translation files of RMU Engine, shared by every micro frontend.

## Overview

rmu-mfe-assets holds the files the web application of RMU Engine loads at run time: the base images of the game under `images/` and the translations, in English and Spanish, under `locales/`. It also holds the scripts that check them and that build the image manifest and the thumbnails.

It is not a React application and, despite its name, not a Module Federation remote. It is a tree of static files served by nginx. The gateway of [rmu-platform](https://github.com/labcabrera/rmu-platform) publishes it under `/mfe/assets/`, where [rmu-mfe-shell](https://github.com/labcabrera/rmu-mfe-shell) and the remotes fetch translations and images. [rmu-api-media](https://github.com/labcabrera/rmu-api-media) reads its manifest to list the base images.

![System context](docs/diagrams/c4-context.svg)

Source of the diagram: [docs/diagrams/c4-context.puml](docs/diagrams/c4-context.puml). The project is part of [RMU Engine](https://github.com/labcabrera/rmu-platform).

## Getting started

Prerequisites:

- Node.js 24 and npm, for the scripts. This project uses npm, not pnpm.
- Python 3, for the local server.
- Docker, to build the image and to run the rest of RMU Engine from rmu-platform.
- The other RMU checkouts next to this one, for the checks that read them.

```bash
npm ci       # installs sharp, used to scale images
make check   # image folders and translations
make start   # writes the manifest and the thumbnails, serves on http://localhost:4000
```

`make convert`, `make thumbs` and `make start` run `npm ci` on their own when `sharp` is missing.

## Local development

`make help` lists every target. The Makefile only wraps the scripts of `scripts/`, Docker and the AWS CLI.

The files are seen through the gateway of rmu-platform at http://localhost/mfe/assets/. Start the stack there (`make up`), then choose how this project is served:

| How | Commands |
| --- | --- |
| Local server | `make mfe-dev s=assets` in rmu-platform stops the container, and `make start` here serves the checkout on port 4000, where the gateway falls back. A changed file is served at once. `make mfe-container s=assets` goes back to the container. |
| Container built from this checkout | `make docker-build`, which builds `labcabrera/rmu-mfe-assets:local`, then start the container again in rmu-platform. |

The targets by purpose:

| Purpose | Targets |
| --- | --- |
| Serve | `start` |
| Images | `convert`, `manifest`, `thumbs` |
| Translations | `split-locales`, `data-keys`, `spell-source` |
| Checks | `check`, `check-namespaces`, `check-code`, `check-tables`, `check-spell-texts`, `check-skill-texts` |
| Delivery | `docker-build`, `docker-push`, `deploy-aws` |

How the namespaces of `locales/` are organized and how to add keys and images is in [docs/development/content.md](docs/development/content.md).

`images/manifest.json` and `images/thumbs/` are generated and not versioned.

## Configuration

The served files need no configuration and the container reads no environment variable. Only `make deploy-aws` reads a `.env` file, with the target bucket and the CloudFront distribution: `.env.example` has the template. The variables, and those of the frontends that point to this project, are described in [docs/architecture/configuration.md](docs/architecture/configuration.md).

## Testing

The project has no test framework. Its checks are scripts that verify the content:

```bash
make check              # image folders, language pairs, sorted keys, missing translations
make check-namespaces   # keys of a micro frontend namespace are used by it alone (needs the workspace)
make check-code         # image paths written in the frontends exist (needs the workspace)
make check-tables       # translations of the attack table texts (needs rmu-api-attack-tables)
make check-spell-texts  # translations of the spells (needs the local stack)
make check-skill-texts  # descriptions of the skills (needs the local stack)
```

They are run by hand: the repository has no CI workflow. See [docs/development/testing.md](docs/development/testing.md).

## Documentation

Architecture, configuration, security, content, testing and deployment: [docs/](docs/index.md). How the image is built and published is described in [docs/deployment/deployment.md](docs/deployment/deployment.md).
