#!/usr/bin/env bash
set -euo pipefail

npm run build:dist

cd dist
cd ..
node build/write-artifacts.mjs
cd dist
MODULE_SHA256="$(cut -d ' ' -f 1 profitos-crypto.iife.js.sha256)"
MODULE_SRI="$(cat profitos-crypto.iife.js.sri)"

cd ..
node build/render-decrypt-html.mjs "$MODULE_SHA256" "$MODULE_SRI"

cd dist
sha256sum decrypt.html > decrypt.html.sha256
