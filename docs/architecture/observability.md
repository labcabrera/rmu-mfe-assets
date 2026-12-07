# Observability

This document describes what rmu-mfe-assets emits to observe it in operation: logs, metrics, traces and health checks. It is intended for developers and for whoever operates the project.

## Logs

The container runs nginx, which writes one access line per request and its errors to standard output and standard error. The lines are in the default nginx format, not JSON. A request for a file that does not exist is answered with `404` and appears there.

The local server, `local-start.py`, prints one line per request to the terminal.

## Metrics

Not applicable. The container serves static files and exposes no metrics endpoint.

## Traces

Not applicable. The project receives plain file requests and calls no other service.

## Health checks

| Endpoint | Purpose |
| --- | --- |
| `GET /locales/common_en.json` | The container is healthy when nginx serves this file, the largest namespace and the first one the shell loads. |

The check is declared in the Compose files of rmu-platform, not in the image. It runs every 10 seconds inside the container.

`GET /images/manifest.json` is not a health check, but rmu-api-media depends on it: without the manifest that API cannot list the base images.

## Dashboards and alerts

Not applicable. No dashboard or alert is defined for this project.
