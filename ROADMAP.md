# Roadmap

The roadmap communicates direction, not a promise of dates or funding. Proposals are accepted through issues and must preserve DeviceStage's local-first, evidence-driven scope.

## 1.0.x — Open-source foundation

- Publish the verified React, TypeScript, and Vite baseline.
- Establish Apache-2.0 licensing, governance, contribution, security, and release workflows.
- Run type, production-build, browser-acceptance, and offline checks in CI.
- Improve public documentation, reproducible fixtures, and issue taxonomy.
- Validate installation and contribution flows on macOS, Windows, and Linux.

## 1.1 — Extensible evidence model

- Version the portable review manifest and document compatibility rules.
- Add a public QA-rule authoring contract with deterministic inputs and outputs.
- Add fixture-based regression tests for community QA rules.
- Improve manifest validation, migration reporting, and corrupted-state recovery.
- Expand text alternatives for graphs, boards, overlays, and review evidence.

## 1.2 — Review collaboration without a backend

- Compare portable review manifests across versions.
- Add local redaction controls for imported screenshots and exported evidence.
- Support review packages that can be opened without modifying the receiver's existing workspace.
- Improve changelog and release-evidence generation from local records.

## Maintainer automation track

Subject to separate review and explicit opt-in, project maintenance may use Codex/API workflows to classify issues and pull requests, propose regression tests, compare schema changes, detect broken navigation or accessibility risks, summarize QA evidence, and draft release notes. Generated output remains source-linked and human-gated.

## Non-goals

- Native iOS or Android compilation.
- Real-device certification or pixel-accuracy claims without comparison evidence.
- Remote execution of user prototypes.
- Silent telemetry, cloud uploads, or automatic external AI requests.
- Redistribution of proprietary application screens, manufacturer assets, or customer files.
