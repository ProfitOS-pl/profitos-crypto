# Security Policy

## Threat Model

`profitos-crypto` is designed for zero-knowledge storage of purchase-cost values where the backend stores encrypted envelopes but never receives plaintext costs or raw derived keys.

Trusted:

- The browser and WebCrypto implementation at the moment of password entry.
- The JavaScript bundle verified by the operator.
- The user's financial password quality and local device security.

Not trusted:

- Backend database confidentiality.
- API transport after plaintext has been encrypted.
- Server-side storage operators with read access to encrypted rows.

## Not Protected

This module does not protect against:

- Malicious server-delivered JavaScript.
- XSS in the consuming application.
- Browser extensions that read DOM, inputs, memory, or network payloads.
- Key loggers, malware, compromised operating systems, or compromised browsers.
- Weak, reused, or disclosed passwords.
- A malicious user who can change the AAD contract before encryption.
- Denial of service, deletion, or rollback of encrypted envelopes.

You must trust the code at the moment of password entry.

## Coordinated Disclosure

Send reports to `security@rise.co.pl`. Please include a clear reproduction, affected version or commit, impact, and any suggested fix. We aim to acknowledge receipt within 5 business days.

## Bug Bounty

There is no paid bug bounty program at this time. Valid security reports may receive public credit if the reporter wants attribution.

## Pinned Dependency Policy

Runtime dependencies are pinned exactly in `package-lock.json`. The current runtime dependency list is intentionally limited to `argon2-browser@1.18.0`; AES-GCM uses WebCrypto. Dependency updates must include regenerated vectors, CI verification, and a reproducible-build hash comparison.
