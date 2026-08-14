# DeviceStage execution evidence

Test date: 2026-08-09. All application, device, QA score, finding, run, checkpoint, recording and export examples are fictional prototype data.

## Open-source release preparation — 2026-08-14

- Recovered the exact verified v1.0.1 archive; SHA-256: `dd215ef6ee7e03c554d3905bd66ce4351875166686fb38d1bfcf2cc1e56f3b72`.
- Preserved all runtime source, public assets, browser scripts, and verified browser evidence from that archive.
- Added Apache-2.0 licensing, third-party notices, governance, contribution, conduct, security, support, maintainer, roadmap, changelog, release, issue, pull-request, Dependabot, and CI files.
- Added package metadata only; dependency ranges and runtime/build/test scripts are unchanged.
- Reconfirmed the stored acceptance evidence contains 67 results: 67 passed, 0 failed, 0 recorded failures, and 0 captured console errors.
- Parsed all JSON records, all GitHub YAML files, and both browser scripts successfully.
- The current isolated workspace could not repeat `npm ci` because package-registry access requires network authority unavailable to this run. A clean GitHub CI pass remains a release gate and must repeat install, type checking, build, browser acceptance, and offline smoke checks before the public release is finalized.

## 1.0.1 retry verification

- Re-ran TypeScript validation and the production Vite build from the preserved source baseline.
- Re-ran the complete browser acceptance suite: 67 passed, 0 failed, 0 console errors.
- Removed the previous test harness's temporary container browser fallback; local browser location is now supplied explicitly with `CHROMIUM_PATH`.
- The first production offline smoke retry exposed a headless environment GLES dependency. Adding `--disable-gpu` to the test runner repaired the harness, and the current offline reload passed with `devicestage-shell-v1` available.

## Delivered files

- Vite/TypeScript scaffold and local font packages
- Six connected workspace pages plus explicit hash router
- Typed domain model and twelve-screen seeded travel-editor workspace
- Reducer/Context state architecture, IndexedDB persistence and localStorage preferences
- Shared `DeviceShell`, `DeviceFrame`, persistent `SystemChrome`, safe-area provider, runtime and QA overlay
- Presentation canvas with one interactive device and flat screen sheets
- Deterministic flow playback, Prototype Inspector, QA run/finding/repair/retest/approval records
- FileReader screenshot/manifest import, local preview relinking and Blob exports
- Runtime cache for continued use after the production app has loaded once
- Responsive navigation and layouts for 390×844, 768×1024 and 1440×900
- Browser acceptance artifacts under `artifacts/browser/`

## Commands run

```bash
npm install
npm run typecheck
npm run build
node scripts/browser-acceptance.mjs
node scripts/offline-smoke.mjs
```

The browser harness was executed against a temporary local Vite server with headless Chromium. It resets to the fictional seed before each run and writes deterministic evidence to `artifacts/browser/acceptance-results.json`.

## Observed failures and repairs

| Observed failure | Repair | Retest result |
|---|---|---|
| QA annotations intercepted prototype clicks | Decoupled annotation visibility from active inspection interception | Twelve-screen runtime traversal passed |
| A spread `key` prop emitted a React console warning | Assigned sheet keys directly at each mapped `ScreenSheet` | Console error capture passed with zero errors |
| Broken Export feedback existed only in an ARIA live region | Added compact visible stage status while retaining live announcements | Broken destination visibly blocked, then repaired |
| A stale `?screen=` deep link could override side-sheet selection | Made router updates synchronous and cleared the one-shot selection query | Side-sheet selection and immersive continuity passed |
| Export Receipt’s Return control had no stored transition | Added stable component/target/transition records for receipt → launch | Keyboard loop back to Launch passed |
| Route changes retained the prior page scroll offset | Reset document scroll on route changes | Project heading and controls render unobscured |
| Reduced Motion duration serialized as scientific notation in Chromium | Accepted the equivalent zero-duration representation in the harness | Reduced Motion selection and playback checks passed |

Seeded product failures were exercised separately: duplicate Timeline chrome was masked; the AI Assistant top inset received a repair note and passing retest; the broken Export route was repaired and replayed; the 30×30 target was changed to 44×44 and retested; presentation/runtime state was aligned and retested; Reduced Motion was enabled and retested. No repair note alone changed a finding to passed.

## Final acceptance result

- 67 browser checks passed
- 0 failed browser checks
- 0 captured console errors
- All six workspace routes reached
- Workspace creation, JSON manifest import and refresh persistence passed
- Portable review manifest Blob download passed
- Both 390×844 and 430×932 shared device profiles were exercised
- All twelve seeded screens traversed in one shared shell
- One `SystemChrome` and one `DeviceShell` observed throughout application route changes
- Immersive entry/exit preserved shell instance and current screen
- Full deterministic flow passed after Export route repair
- Keyboard-only primary workflow passed
- Refresh restored route and current screen
- Offline routes and QA evidence remained usable
- Production service-worker reload succeeded offline after the initial online load
- 390×844, 768×1024 and 1440×900 had no page-level horizontal overflow
- Internal prototype coordinates remained 390 wide while presentation scale changed

## Known limitations

- Geometry, safe-area, touch-target, route and parity checks operate on locally stored prototype records; they are not real-device certification.
- The fictional device drawings are generic profiles, not official Apple or Android manufacturer assets.
- Screenshot chrome detection is a deterministic prototype simulation plus explicit human flags; it is not computer-vision proof.
- No remote browser automation, external AI, media processing, code execution, authentication, Figma API or public hosting is included.
- Offline cold start requires the production app to have completed at least one successful online load so its same-origin assets can be cached.
- Browser storage quotas and clearing site data can remove local records; portable review manifests are the recovery path.
