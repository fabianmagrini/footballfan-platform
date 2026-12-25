#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
for root in aws gcp edge; do
  (
    cd "$root"
    terraform fmt -check
    terraform init -input=false -backend=false -lockfile=readonly
    terraform validate
    terraform test
  )
done
