#!/usr/bin/env bash
# Copy .config/karabiner/space-layer.js into its rule in karabiner.json.
set -euo pipefail
cd "$(dirname "$0")/../.config/karabiner"
new=$(jq --indent 4 -a --rawfile js space-layer.js '
  (.profiles[0].complex_modifications.rules[] | select((.eval_js // "") | contains("space-layer.js"))).eval_js = $js
' karabiner.json)
printf %s "$new" > karabiner.json # in place: Karabiner watches this file
