# Changelog

All notable changes to DeviceStage are documented here. The project follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Planned

- Public feedback and contributor onboarding after the first open-source release.

## [1.0.1] — 2026-08-14

### Added

- Six connected workspace routes for projects, screens, flows, stage, QA, and exports.
- Typed domain model, reducer/Context state architecture, IndexedDB persistence, and local preferences.
- Shared `DeviceShell`, generic device frame, persistent `SystemChrome`, safe-area provider, application runtime, and QA overlay.
- Twelve-screen fictional travel-editor fixture with deterministic route, state, accessibility, motion, and export defects.
- Presentation board, immersive mode, flow repair, deterministic QA retest gates, and portable local exports.
- Browser acceptance suite and production offline smoke check.
- Apache-2.0 license, contribution guide, governance, security policy, issue templates, and CI workflow.

### Fixed

- QA annotations no longer intercept prototype clicks when inspection is inactive.
- Side-sheet and deep-link selection preserve one shared runtime state.
- Export receipt has a stored return transition and visible blocked-route feedback.
- Route changes reset page scroll without remounting the device runtime.
- Reduced-motion serialization is accepted across equivalent Chromium representations.

### Verified

- 67 browser checks passed with zero failures and zero captured console errors.
- TypeScript validation and production Vite build passed.
- Production service-worker reload passed after the initial online load.

[Unreleased]: https://github.com/DQJason/devicestage/compare/v1.0.1...HEAD
[1.0.1]: https://github.com/DQJason/devicestage/releases/tag/v1.0.1
