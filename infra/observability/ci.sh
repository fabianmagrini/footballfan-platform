#!/usr/bin/env bash
# Install the Linux AMD64 drill tools in a temporary directory only.
set -euo pipefail
tools=$(mktemp -d)
trap 'rm -rf -- "$tools"' EXIT
install_drill_tool() {
  local release=$1 checksum=$2
  curl -fsSL --retry 3 --max-time 120 "https://github.com/$release" -o "$tools/package.tar.gz"
  echo "$checksum  $tools/package.tar.gz" | sha256sum -c -
  tar -xzf "$tools/package.tar.gz" --strip-components=1 -C "$tools"
}
install_drill_tool prometheus/prometheus/releases/download/v3.17.0/prometheus-3.17.0.linux-amd64.tar.gz 9a73a05033c76ccec9dba2285eabdd897d347186908fa79417356f915fdb9427
install_drill_tool prometheus/alertmanager/releases/download/v0.35.1/alertmanager-0.35.1.linux-amd64.tar.gz 626bb9ae4486e14044705a6d6a0394f2ad8e3bf40df918f18f15b3d3775aa069
install_drill_tool jaegertracing/jaeger/releases/download/v2.23.0/jaeger-2.23.0-linux-amd64.tar.gz 4b7bd152ed31d2205e4e73b873d289c61cd3fabaecc86443070143448d40b753
PATH="$tools:$PATH" pnpm test:observability
