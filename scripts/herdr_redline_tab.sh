#!/usr/bin/env bash
# Herdr app: Redline (github.com/iampedii/herdr-redline) in a tab of its own.
# Run after installing or updating Redline: a mod can only import files from its
# own folder, so redline-tab holds copies of Redline's.
set -euo pipefail
src="$(cd "$(dirname "$0")/.." && pwd)/.config/herdr-app/mods/redline-tab"
app="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT

mkdir "$stage/redline-tab"
cp "$app"/mods/redline/*.js "$stage/redline-tab/"
cp "$src"/{main.js,mod.json} "$stage/redline-tab/" # over Redline's main.js
herdr-app check "$stage/redline-tab"
rm -rf "${app:?}/mods/redline-tab"
cp -R "$stage/redline-tab" "$app/mods/redline-tab"
echo "redline-tab installed"
