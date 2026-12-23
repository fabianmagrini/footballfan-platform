#!/usr/bin/env bash
set -euo pipefail
lock=$1
dir=$(dirname "$lock")
node infra/scan-cli.mjs "$lock" > "$dir/scanned.json"
refs=()
for role in web api worker; do
  ref=$(node -p 'require(process.argv[1]).images[process.argv[2]]' "$dir/scanned.json" "$role")
  [[ "$ref" == "$REGISTRY/$role@"* ]]
  gh attestation verify "oci://$ref" --repo "$GITHUB_REPOSITORY" \
    --signer-workflow "$GITHUB_REPOSITORY/.github/workflows/candidates.yml" \
    --source-digest "$GITHUB_SHA" --format json > "$dir/verified-$role.json"
  refs+=("$ref")
done
bash infra/test-images.sh "${refs[1]}" "${refs[0]}" "${refs[2]}"
