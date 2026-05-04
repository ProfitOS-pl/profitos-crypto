# RAPORT

## Build output

- Bundle: `dist/profitos-crypto.iife.js`
- SHA-256: `9849216b4b5997d1c7ea4e44bb8d481053ee74dfc1aad13e3439ec67509c44b3`
- SRI: `sha384-AVrRFxZIN2vVBGsfro28f/cl3QPIQMtdVHtg9UAjr34y0JzuSGILMdeVCLzNbxUf`
- Dist size at local build: `159514 bytes` total for top-level `dist` files after `build/build.sh`

## Runtime dependencies

- `argon2-browser@1.18.0`
- WebCrypto `globalThis.crypto.subtle` for AES-256-GCM

## PR checklist

- [x] `npm run typecheck` zielony
- [x] `npm run lint` zielony
- [x] `npm run test` zielony, coverage >= 90% dla `src/`
- [x] `npm run build:reproducible` daje identyczny SHA-256 w 3 kolejnych runach (`9849216b4b5997d1c7ea4e44bb8d481053ee74dfc1aad13e3439ec67509c44b3`)
- [x] `vectors.json` zawiera >=20 wektorów, w tym DEFAULT KDF z ProfitOS
- [x] `grep -E "fetch\(|XMLHttpRequest|WebSocket|sendBeacon" tools/decrypt.html` = pusty wynik
- [ ] `decrypt.html` otwarty offline (airplane mode) deszyfruje wektor referencyjny
- [x] README sekcja „Reproducing the build" jest skopiowalna
- [x] LICENSE = MIT, copyright „Rise sp. z o.o."
- [x] Brak importów typu `skuCostAad`, `computeFinancials`, `VAULT_VERIFIER_AAD`
- [x] Brak side-effectów na top-level w API; testowy workaround dla Node `fetch` działa wyłącznie podczas `deriveKey`
- [x] Sourcemaps wyłączone w produkcyjnym IIFE
- [x] `package-lock.json` zacommitowany; `npm ci` używany w CI i Docker
- [ ] Workflow `release.yml` przetestowany dry-run (`act`) lub ręcznym tagiem

## Uwagi

- `tools/decrypt.html` jest szablonem bez kodu sieciowego. `build/build.sh` tworzy `dist/decrypt.html` z inline bundle i CSP hash. Finalny `dist/decrypt.html` też przechodzi grep dla `fetch(`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`.
- Spec jednocześnie wymagał AAD jako ASCII i wektorów z polskimi znakami. Implementacja zachowuje dosłowny string AAD i koduje go przez `TextEncoder`, bez normalizacji, zgodnie z dotychczasowym zachowaniem ProfitOS.
