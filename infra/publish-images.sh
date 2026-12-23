#!/usr/bin/env bash
set -euo pipefail
: "${GITHUB_OUTPUT:?}" "${RUNNER_TEMP:?}" "${GITHUB_SHA:?}" "${REGISTRY:?}" "${ARCH:?}"
refs=()
for role in web api worker; do
  repo="$REGISTRY/$role"
  tag="$repo:rc-$GITHUB_SHA-$ARCH-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
  docker tag "footballfan-$role:candidate" "$tag"
  docker push "$tag" | tee "$RUNNER_TEMP/$role.push"
  digest=$(awk '/digest: sha256:/ {print $3}' "$RUNNER_TEMP/$role.push")
  [[ "$digest" =~ ^sha256:[0-9a-f]{64}$ ]]
  echo "$role=$digest" >> "$GITHUB_OUTPUT"
  refs+=("$repo@$digest")
done
node infra/lock.mjs "linux/$ARCH" "${refs[@]}" > "$RUNNER_TEMP/lock.json"
