#!/usr/bin/env bash
# Usage: ./verify-release.sh vX.Y.Z
set -euo pipefail

TAG="${1:?usage: $0 vX.Y.Z}"
REPO="wojciechskarbek-pixel/profitos-crypto"
TMP=$(mktemp -d)
trap "rm -rf $TMP" EXIT
cd "$TMP"

gh release download "$TAG" --repo "$REPO" \
  -p "profitos-crypto.iife.js" \
  -p "profitos-crypto.iife.js.sha256" \
  -p "profitos-crypto.iife.js.sri"

sha256sum -c profitos-crypto.iife.js.sha256
echo "OK: SHA-256 matches release manifest."

if command -v gh >/dev/null && gh attestation --help >/dev/null 2>&1; then
  gh attestation verify profitos-crypto.iife.js --owner wojciechskarbek-pixel
  echo "OK: GitHub attestation valid."
else
  echo "SKIP: gh attestation CLI not available."
fi
