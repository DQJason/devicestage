# DeviceStage

> A local-first presentation runtime and deterministic QA workspace for mobile interactive prototypes.

[![CI](https://github.com/DQJason/devicestage/actions/workflows/ci.yml/badge.svg)](https://github.com/DQJason/devicestage/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-18-149ECA.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6.svg)](https://www.typescriptlang.org/)

DeviceStage helps product designers, product managers, and design engineers turn a collection of mobile screens into one reviewable runtime. It combines device presentation, route playback, state continuity, deterministic QA findings, repair/retest gates, and portable review evidence without requiring a backend.

The included **Travel Editor Prototype Showcase** is fictional seed data. It performs no real media processing, uses no official manufacturer assets, uploads nothing, and does not claim real-device certification.

![DeviceStage presentation stage](artifacts/browser/desktop-stage.png)

## Why DeviceStage exists

Mobile prototypes often look correct as isolated screens but fail when they are mounted inside a shared device shell and exercised as a real flow. Common failures include duplicate status bars, safe-area collisions, broken destinations, undersized touch targets, presentation/runtime state drift, and motion-dependent tasks.

DeviceStage makes those failures reproducible. It stores prototype definitions locally, runs one shared runtime across presentation and immersive modes, records deterministic QA evidence, and requires a current passing retest before a checkpoint can be approved.

## Current capabilities

- Six connected workspaces: Projects, Screens, Flows, Stage, QA Lab, and Exports.
- One active `DeviceShell` shared across board, immersive, playback, and QA contexts.
- Generic 390×844, 430×932, and 412×915 mobile review profiles.
- Twelve-screen fictional travel-editor seed flow with intentionally repairable defects.
- Typed screen, component, target, transition, state, viewport, finding, run, and checkpoint records.
- Local screenshot and JSON manifest previews through `FileReader`.
- IndexedDB persistence with localStorage reserved for small preferences.
- Deterministic route playback and local QA rule evaluation.
- JSON and Markdown exports generated as local Blob downloads.
- Same-origin service-worker cache for repeat use after the first successful production load.
- Keyboard workflow, reduced-motion states, responsive layouts, and offline reload coverage.

## Quick start

Requirements: Node.js 20+ and npm.

```bash
git clone https://github.com/DQJason/devicestage.git
cd devicestage
npm ci
npm run dev
```

Open the URL printed by Vite. The default hash route is `#/projects`.

### Validate a production build

```bash
npm run typecheck
npm run build
npm run preview
```

### Replay browser acceptance

Start the dev server on port 4173, point the harness to a locally installed Chromium or Chrome executable, and run:

```bash
CHROMIUM_PATH=/path/to/chromium npm run test:acceptance
```

With the production preview running on port 4174, the offline reload check is:

```bash
CHROMIUM_PATH=/path/to/chromium npm run test:offline
```

The verified 1.0.1 baseline records 67 passing browser checks, zero failed checks, zero captured console errors, a passing TypeScript/Vite build, and a passing production offline reload. See [EXECUTION_EVIDENCE.md](EXECUTION_EVIDENCE.md) for the exact scope and limitations.

## Product map

| Route | Purpose |
| --- | --- |
| `#/projects` | Workspace library, readiness, create/duplicate/archive/delete, and device selection |
| `#/screens` | Screen registry, local screenshot/JSON import, bounds, chrome masking, components, targets, and routes |
| `#/flows` | Route graph, text alternative, ordered steps, checkpoints, deterministic playback, and route repair |
| `#/stage` | Presentation board, four flat sheets, one active device runtime, immersive mode, and flow controls |
| `#/qa` | Deterministic findings, evidence, repair notes, retest gates, approvals, and run comparison |
| `#/exports` | Device/screen manifests, Markdown reports, portable review manifest, and persistence controls |

Deep links support screen, flow, board, finding, checkpoint, and export IDs. The compact **Test state** menu exposes loading, empty, import, file, chrome, bounds, route, runtime, assistant, QA, persistence, offline, export, and recovery states without source edits.

## Runtime architecture

The active prototype uses exactly these layers:

1. `PresentationCanvas` — board, sheets, labels, canvas controls, and annotations.
2. `DeviceFrame` — bezel, clipping, corner radius, and generic island/speaker representation.
3. `SystemChrome` — review time, signal/Wi-Fi/battery, insets, and home indicator.
4. `AppRuntime` — registry-backed navigation, shared state, overlays, and history.
5. `ScreenContent` — page-specific content and local interactions.
6. `QAOverlay` — measurement guides and findings without changing application layout.

Presentation and immersive modes reuse the same `DeviceShell`, runtime session, and shared state object. Flat sheets are previews and do not mount additional runtime stores.

## Repository map

- `src/domain/` — typed data model and fictional seed bundle.
- `src/state/AppContext.tsx` — reducer, hash router, state commands, and deterministic playback.
- `src/services/db.ts` — IndexedDB records and local preview blobs.
- `src/services/exports.ts` — Blob-based JSON and Markdown artifacts.
- `src/components/device/` — shared shell and twelve React screens.
- `src/components/stage/` — presentation sheets, canvas, and immersive controls.
- `src/components/qa/` — deterministic inspection and QA evidence UI.
- `scripts/` — browser acceptance and offline smoke checks.
- `artifacts/browser/` — verified acceptance results and fictional UI screenshots.

## Privacy and safety boundary

- DeviceStage has no backend, authentication, telemetry, analytics, or remote AI integration.
- Imported files and generated review artifacts remain on the user's device.
- The service worker fetches only same-origin application resources.
- Browser storage can be cleared by the browser; portable review manifests are the recovery path.
- QA rules evaluate stored prototype records. They do not replace native accessibility testing, real-device testing, security review, or platform certification.

See [SECURITY.md](SECURITY.md) for vulnerability reporting and supported versions.

## Contributing

Contributions are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md), review the [Code of Conduct](CODE_OF_CONDUCT.md), and use the repository's issue templates. The [roadmap](ROADMAP.md) separates current capabilities from proposed work, while [GOVERNANCE.md](GOVERNANCE.md) explains decision and maintainer roles.

## License

DeviceStage is licensed under the [Apache License 2.0](LICENSE). Third-party packages and bundled fonts retain their own licenses; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
