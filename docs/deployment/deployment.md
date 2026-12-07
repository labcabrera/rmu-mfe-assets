# Deployment

This document describes how rmu-mfe-assets is built and deployed. It is intended for developers and for whoever operates the project.

## Deployable unit

A container image, `labcabrera/rmu-mfe-assets`. It is nginx serving two folders on port 80: `images/`, with the manifest and the thumbnails, and `locales/`. It publishes no port of its own: the gateway of rmu-platform serves it under `/mfe/assets/`, and rmu-api-media reaches it by its container name.

The image is built in two stages. The first one, on Node.js 24, installs `sharp`, writes `images/manifest.json` and writes the thumbnails. The second one copies the images, the generated files and the locales into nginx. Node.js and the scripts are not in the final image.

`.dockerignore` keeps out `images/user-data/`, shell scripts inside `images/`, the local thumbnails, `locales/merge-locales.py` and `.env`. Everything else under `images/` and `locales/` is served, including files that are not images.

nginx answers every file with `Cache-Control: no-cache` and compresses JSON, SVG and plain text. A path that does not exist is a `404`.

## Pipeline

The project has no CI workflow. Every step is run by hand.

| Stage | Trigger | Purpose |
| --- | --- | --- |
| Check | `make check`, `make check-namespaces` and `make check-code`, run by hand | Verifies the content. See [Testing](../development/testing.md). |
| Build | `make docker-build`, or `make build-local` in rmu-platform | Builds `labcabrera/rmu-mfe-assets:local` from the checkout. |
| Publish | `make docker-push IMAGE_TAG=<tag>`, run by hand | Builds the image with that tag and pushes it to Docker Hub. |

`docker-build` is a plain `docker build`: the image is built for the platform of the machine that runs it.

## Environments

| Environment | Purpose | Promotion trigger |
| --- | --- | --- |
| Local | Development, with the stack of rmu-platform. | `make docker-build` here or `make build-local` in rmu-platform, then starting the container again. Or `make start`, with the container stopped. |
| Production | The public deployment, with the Compose files of rmu-platform. | The tag of the image is set by hand in `RMU_MFE_ASSETS_VERSION`, in the environment file of rmu-platform. |

In rmu-platform the service `rmu-mfe-assets` belongs to the `mfes` profile, restarts unless stopped and is limited to 64 MB of memory. When `RMU_MFE_ASSETS_VERSION` is not set, Compose uses the tag `latest`. The local environment file of rmu-platform sets it to `local`.

The Makefile has a second way to publish the files, without a container: `make deploy-aws` writes the manifest and the thumbnails, synchronizes `images/` and `locales/` with a folder of an S3 bucket, deleting what is no longer in the checkout, and invalidates a CloudFront distribution. It needs `.env` and the AWS CLI. It never touches other folders of the bucket, and it excludes `images/user-data/`. The Compose files of rmu-platform do not use this path.

## Configuration per environment

The image is the same in every environment and takes no configuration. What changes per environment is where the consumers look for it: `RMU_MFE_ASSETS_URI` in the frontends and `RMU_MEDIA_BASE_MANIFEST_URI` in rmu-api-media. See [Configuration](../architecture/configuration.md).

## Release and rollback

The project has no release flow: no version in `package.json`, no changelog and no git tags. There is one branch, `develop`. An image is identified only by the tag given to `make docker-push`. The production example of rmu-platform uses the date of the build as the tag.

The files are not versioned by name and are always revalidated by the browser, so a new image is picked up on the next load of the page. rmu-api-media keeps the manifest in memory and asks for it again after a short time, so new base images appear there without restarting it.

To roll back, set the previous tag in rmu-platform and start the container again.

The content must stay compatible with what is deployed around it:

- A frontend that uses a new key shows the key itself until the assets that carry it are deployed. Deploy the assets first, or together.
- Removing or renaming a key or an image breaks the frontends and the stored data that still use it. Remove it only after the versions that use it are gone.
- A key moved from `common` to the namespace of a micro frontend is found by a deployed frontend through the fallback list of the shell, so that move needs no coordinated release.
