# Security

This document describes how rmu-mfe-assets is accessed, and how it treats credentials and sensitive data. It is intended for developers and security reviewers.

## Overview

The project serves public static files. It exposes no API, runs no code in the browser and stores nothing. Everything under `images/` and `locales/` in the repository can be read by anyone who reaches the gateway, signed in or not, so nothing private belongs in those folders. The repository itself is public.

## Inbound authentication

Not applicable. The files are served without authentication. The shell loads the translations when it starts, and part of RMU Engine, the wiki, is open without signing in.

nginx answers every request with `Access-Control-Allow-Origin: *`, so the files can also be loaded from another origin, such as a dev server opened on its own port. The local server sends the same header.

## Authorization

Not applicable. There are no users, roles or protected files. Only `GET` requests have an effect: the servers write nothing.

## Outbound credentials

The served project calls nothing. The tooling uses credentials in two places:

| Tool | Credential | Source |
| --- | --- | --- |
| `make deploy-aws` | AWS credentials with write access to the bucket and to the CloudFront distribution. | The AWS CLI profile, or `.env`. |
| `make spell-source`, `check-spell-texts`, `check-skill-texts`, `data-keys` | User and password of the local MongoDB. | Read by `scripts/mongo-migrate.sh` of rmu-platform from its own environment file. This project never holds them. |

The scripts that read MongoDB only run queries: they write nothing to the database.

## Secrets management

The only file that may hold a secret is `.env`, when AWS keys are written in it instead of using a profile. It is in `.gitignore` and in `.dockerignore`.

`local-start.py` serves the whole checkout, not only `images/` and `locales/`, and listens on every network interface of the machine. While it runs, any file of the working directory, `.env` included, can be read from the local network on port 4000. Prefer an AWS CLI profile to keys in `.env`.

## Sensitive data

The project holds no personal data. Images uploaded by users are not stored here: they belong to rmu-api-media. The local folder `images/user-data/` is ignored by git, left out of the container image and excluded from the upload to S3.

The repository is public, so the content itself is subject to one rule: copyrighted Rolemaster content, such as rule text or tables of the books, is not committed, and texts that explain the game are written in the project's own words. See [Content](../development/content.md).

## API security profile

Not applicable. The project exposes static files, not an API, and it consumes none.
