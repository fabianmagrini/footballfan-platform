#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export CHECKPOINT_DISABLE=1
for root in aws bootstrap gcp edge; do
  (
    cd "$root"
    terraform fmt -check
    terraform init -input=false -backend=false -lockfile=readonly
    terraform validate
    terraform test
  )
done
