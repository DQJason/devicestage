# Contributing to DeviceStage

Thank you for helping make mobile prototype review more reproducible. DeviceStage welcomes focused bug fixes, QA rules, accessibility improvements, documentation, test coverage, and carefully scoped product extensions.

By submitting a contribution, you agree that it is licensed under the Apache License 2.0.

## Before opening a pull request

1. Search existing issues and pull requests.
2. Open an issue for a behavioral change, new QA rule, schema change, or major UI change.
3. Keep proposals inside the boundaries documented in `README.md` and `ROADMAP.md`.
4. Never include customer files, private prototypes, credentials, copyrighted screenshots, or manufacturer assets.

Small documentation fixes and obvious test repairs may be submitted directly.

## Development setup

Requirements: Node.js 20+ and npm.

```bash
npm ci
npm run dev
```

Before submitting:

```bash
npm run typecheck
npm run build
```

If the change affects routing, state, device chrome, QA, exports, persistence, offline behavior, or responsive layouts, also run the browser acceptance suite:

```bash
CHROMIUM_PATH=/path/to/chromium npm run test:acceptance
```

For service-worker or production-cache changes, run the preview on port 4174 and execute:

```bash
CHROMIUM_PATH=/path/to/chromium npm run test:offline
```

## Engineering expectations

- Preserve the one-shared-runtime contract: presentation and immersive modes must reuse the same `DeviceShell`, `SystemChrome`, runtime session, and state object.
- Keep the domain model explicit and typed. Avoid hidden mutable state and screen-specific routing exceptions.
- QA findings must be deterministic over stored evidence. A repair note must never pass its own finding.
- Maintain keyboard access, visible focus, reduced-motion behavior, and responsive layouts.
- Keep user files local. New telemetry, analytics, remote uploads, authentication, external AI, or remote execution require an approved design and security proposal before implementation.
- Use generic device profiles and fictional seed content. Do not add proprietary brand assets or claim platform certification.
- Do not weaken existing failure states or test assertions merely to make a check pass.

## Pull request checklist

- Explain the problem and user impact.
- Describe the implementation and any model/schema change.
- Include before/after evidence for UI or behavior changes.
- Add or update deterministic test coverage.
- Record limitations, compatibility risks, and migration needs.
- Confirm `npm run typecheck` and `npm run build` pass.
- Keep the pull request focused; unrelated changes belong in separate pull requests.

## Review and merge

A maintainer reviews scope, correctness, accessibility, privacy, deterministic behavior, and evidence. Changes to schemas, persistence, security boundaries, governance, or licensing require explicit maintainer approval. Maintainers may ask for a smaller change or a follow-up issue when a pull request combines unrelated concerns.

See `GOVERNANCE.md` and `MAINTAINERS.md` for decision and release responsibilities.
