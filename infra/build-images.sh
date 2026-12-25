#!/usr/bin/env bash
set -euo pipefail
revision=$(git rev-parse HEAD)
if [[ -n ${GITHUB_ACTIONS:-} ]]; then
  test "$revision" = "$GITHUB_SHA"
  test -z "$(git status --porcelain)"
else
  if [[ -n $(git status --porcelain) ]]; then revision=local; fi
fi
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
for role in api worker web; do
  dir="$work/$role"
  app="apps/$role"
  mkdir -p "$dir/$app"
  cp package.json pnpm-lock.yaml pnpm-workspace.yaml "$dir/"
  for pkg in "$app" packages/*; do
    mkdir -p "$dir/$pkg"
    cp "$pkg/package.json" "$dir/$pkg/"
  done
  (cd "$dir" && pnpm --filter "@footballfan/$role..." install --offline --prod --ignore-scripts --frozen-lockfile)
  for pkg in "$app" packages/*; do
    if [[ "$pkg" == "$app" || -d "$dir/$pkg/node_modules" ]]; then
      cp -R "$pkg/dist" "$dir/$pkg/"
    fi
  done
  if [[ "$role" == web ]]; then
    cp apps/web/scripts/sidecar.mjs "$dir/$app/dist/"
    cp apps/web/scripts/serve.mjs "$dir/$app/dist/main.js"
  else
    cp -R "$app/migrations" "$dir/$app/"
  fi
  cp infra/docker/app/check.mjs "$dir/$app/dist/"
  rm "$dir/pnpm-lock.yaml" "$dir/pnpm-workspace.yaml"
  docker build --provenance=false --build-arg "REVISION=$revision" --build-arg "ROLE=$role" \
    -f infra/docker/app/Dockerfile -t "footballfan-$role:candidate" "$dir"
done
