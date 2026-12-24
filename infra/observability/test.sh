#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
promtool check config prometheus.yml
promtool test rules rules.test.yml
amtool check-config alertmanager.yml
jaeger validate --config=jaeger.yaml
node drill.mjs
