# Configuration

This document describes how rmu-mfe-assets is configured and lists every configuration variable it reads. It is intended for developers and for whoever deploys the project.

## Configuration sources

The served files need no configuration. The container image has no `env-config.js` and reads no environment variable: nginx serves `images/` and `locales/` with the fixed settings of `docker/nginx.conf`.

Configuration only exists in the tooling:

1. Variables of `make`, given on the command line (`make docker-push IMAGE_TAG=<tag>`).
2. The `.env` file, read only by `make deploy-aws`. The target stops when the file is missing.
3. Constants inside the scripts, such as the thumbnail sizes or the list of image categories. They are changed in the script.

Where the frontends find this project is configuration of the frontends, not of this project. It is listed below because a deployment has to keep both in step.

## Profiles and environments

The project has no profiles. The same image runs in every environment. Locally, `local-start.py` always serves the checkout on port 4000, with no setting.

## Secrets

The served files hold no secrets. `make deploy-aws` needs AWS credentials: it uses the default profile of the AWS CLI, or the profile or keys set in `.env`. That file is not versioned and is left out of the container image.

## Configuration variables

Variables of `make`:

| Name | Description | Type | Required | Default | Secret |
| --- | --- | --- | --- | --- | --- |
| `IMAGE` | Name of the container image built by `docker-build` and `docker-push`. | String | No | `labcabrera/rmu-mfe-assets` | No |
| `IMAGE_TAG` | Tag of the container image. | String | No | `local` | No |
| `c` | Image categories `make convert` scales. | List | No | `items weapons armor` | No |

Variables of `.env`, read by `make deploy-aws`. `.env.example` has the template:

| Name | Description | Type | Required | Default | Secret |
| --- | --- | --- | --- | --- | --- |
| `S3_BUCKET` | Target bucket. | String | No | `rmu-static-assets-pro` | No |
| `S3_PREFIX` | Folder of the bucket the files go to. | String | No | `rmu-mfe-assets` | No |
| `AWS_REGION` | Region of the bucket. | String | No | `eu-west-1` | No |
| `CLOUDFRONT_DISTRIBUTION_ID` | Distribution in front of the bucket, invalidated after the upload. | String | Yes | - | No |
| `AWS_PROFILE` | Profile of the AWS CLI. | String | No | Default profile | No |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Credentials, when no profile is used. | String | No | - | Yes |

The comments of `.env.example` name a script `aws-deploy.sh`. That script no longer exists: the variables are read by the `deploy-aws` target of the Makefile.

Variables of other projects that point to this one:

| Name | Read by | Description | Value in rmu-platform |
| --- | --- | --- | --- |
| `RMU_MFE_ASSETS_URI` | Every frontend | Base URL of the images and, by default, of the translations. | `/mfe/assets/` |
| `RMU_MFE_I18N_URI` | rmu-mfe-shell | Base URL of the translations, when they are not served with the images. | Empty |
| `RMU_MEDIA_BASE_MANIFEST_URI` | rmu-api-media | URL of the manifest of base images. | `http://rmu-mfe-assets/images/manifest.json` |
| `RMU_MFE_ASSETS_VERSION` | Compose of rmu-platform | Tag of the image of this project. | `latest` when not set |

Constants of the scripts:

| Constant | Script | Value |
| --- | --- | --- |
| Image categories | `build-manifest.mjs` | `actions`, `armor`, `avatars`, `backgrounds`, `cultures`, `doc`, `generic`, `icons`, `items`, `npcs`, `photos`, `professions`, `races`, `spells`, `weapons` |
| Thumbnail sizes and quality | `build-thumbs.mjs` | 128 and 512 px, WebP quality 80 |
| Image size | `convert-images.mjs` | 300 px, 100 px for `icons` |
| Namespaces split by micro frontend | `split-locales.mjs` | `core`, `strategic`, `tactical`, `tactical-board`, `npcs`, `spells` |
