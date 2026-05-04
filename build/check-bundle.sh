#!/usr/bin/env bash
set -euo pipefail

BUNDLE="dist/profitos-crypto.iife.js"
if [ ! -f "$BUNDLE" ]; then
  echo "FAIL: $BUNDLE not found"
  exit 1
fi

BLACKLIST=("argon2-browser" "libsodium" "tweetnacl" "@noble" "process.env" "Date.now(" "new Date(")
fail=0
for term in "${BLACKLIST[@]}"; do
  if grep -F -q -- "$term" "$BUNDLE"; then
    echo "FAIL: bundle contains forbidden term: $term"
    fail=1
  fi
done

if [ $fail -eq 0 ]; then
  echo "OK: bundle clean"
fi
exit $fail
