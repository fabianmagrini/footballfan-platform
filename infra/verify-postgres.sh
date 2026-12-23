#!/usr/bin/env bash
set -euo pipefail
# CI scans the exact local build without giving Trivy the Docker socket.
image=footballfan-postgres:17-vector1
scanner=aquasec/trivy@sha256:8f6bb947dbc528902e11f2f5be52f7b519f6a39d5d148f41166f2040499768fb
docker compose build --pull --no-cache postgres
image_id=$(docker image inspect --format '{{.Id}}' "$image")
docker image inspect --format '{{.Architecture}} {{.Id}}' "$image"
archive=$(mktemp)
trap 'rm -f -- "$archive"' EXIT
docker image save -o "$archive" "$image"
docker run --rm -v "$archive:/image.tar:ro" "$scanner" image --input /image.tar \
  --scanners vuln --severity HIGH,CRITICAL --exit-code 1 --no-progress
test "$image_id" = "$(docker image inspect --format '{{.Id}}' "$image")"
node infra/test-postgres.mjs "$image"
