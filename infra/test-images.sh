#!/usr/bin/env bash
# No host ports, external database URLs or enabled schedulers.
set -euo pipefail
api=footballfan-api:candidate
web=footballfan-web:candidate
worker=footballfan-worker:candidate
if [[ $# != 0 ]]; then
  [[ $# == 3 || $# == 6 ]]
  api=$1 web=$2 worker=$3
  for ref in "$@"; do
    [[ "$ref" =~ @sha256:[a-f0-9]{64}$ ]] || exit 2
    docker pull "$ref"
  done
fi
net="ff-test-$$-$RANDOM"
docker network create --internal "$net" >/dev/null
cleanup() {
  docker rm -fv "$net-web" "$net-api" "$net-db" >/dev/null 2>&1 || true
  docker network rm "$net" >/dev/null
}
trap cleanup EXIT
db=postgresql://postgres:synthetic@db:5432/postgres
docker run --pull=never -d --network "$net" --name "$net-db" --network-alias db \
  -e POSTGRES_PASSWORD=synthetic footballfan-postgres:17-vector1
wait_for() {
  for i in {1..40}; do
    if docker exec "$1" "${@:2}" >/dev/null 2>&1; then return; fi
    sleep 1
  done
  docker logs "$1"
  return 1
}
wait_for "$net-db" pg_isready -h 127.0.0.1 -U postgres
run=(docker run --pull=never --read-only --network "$net" --cap-drop ALL --security-opt no-new-privileges)
exercise() {
  local phase=$1 api=$2 web=$3 worker=$4
  echo "Starting $phase with $api $web $worker"
  for ref in "$api" "$web" "$worker"; do
    test "$(docker image inspect -f '{{.Config.User}}' "$ref")" = 65532
  done
  if [[ $phase != rollback ]]; then
    "${run[@]}" --rm -e DATABASE_URL="$db" "$api" dist/db/cli.js migrate
  fi
  if [[ $phase == baseline || $phase == smoke ]]; then
    "${run[@]}" --rm -e DATABASE_URL="$db" -e NODE_ENV=test "$api" dist/db/cli.js seed
  fi
  "${run[@]}" -d --name "$net-api" --network-alias api -e DATABASE_URL="$db" "$api"
  wait_for "$net-api" node dist/check.mjs
  "${run[@]}" -d --name "$net-web" -e API_ORIGIN=http://api:3001 "$web"
  wait_for "$net-web" node dist/check.mjs
  docker exec "$net-web" node --input-type=module -e '
  import assert from "node:assert/strict";
  assert.equal((await fetch("http://api:3001/api/v1/ready")).status,200);
  const origin="http://localhost:3000";
  const response=await fetch(origin+"/",{headers:{accept:"text/html"}});
  assert.equal(response.status,200);
  assert.match(response.headers.get("cache-control"),/no-store/);
  const html=await response.text();
  assert.match(html,/Top stories/);
  assert.doesNotMatch(html,/Matildas name squad/);
  assert.equal((await fetch(origin+"/stories/matildas-announce-sydney-window-squad",{headers:{accept:"text/html"}})).status,404);
  const asset=html.match(/\/assets\/[\w.-]+\.css/)[0];
  assert.match((await fetch(origin+asset)).headers.get("content-type"),/text\/css/);
  assert.equal((await fetch(origin+"/missing",{headers:{accept:"text/html"}})).status,404);
  '
  "${run[@]}" --rm "$worker" | grep '"automatedPublication":false'
  if log=$("${run[@]}" --rm "$worker" dist/ingest.js 2>&1); then exit 1; fi
  grep -q "Explicit ingestion enablement" <<< "$log"
  docker exec "$net-db" psql -XAt -U postgres -c "select count(*) from stories where id='story-matildas-window'" | grep -qx 1
  docker rm -f "$net-web" "$net-api" >/dev/null
  echo "Passed $phase"
}
if [[ $# == 6 ]]; then
  exercise baseline "$4" "$5" "$6"
  exercise promotion "$api" "$web" "$worker"
  exercise rollback "$4" "$5" "$6"
else
  exercise smoke "$api" "$web" "$worker"
fi
