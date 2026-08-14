# Maintainer playbook

This document turns DeviceStage maintenance into a repeatable, auditable workflow.

## Current maintainers

| GitHub | Role | Responsibilities |
| --- | --- | --- |
| `DQJason` | Lead maintainer | Scope, triage, review, releases, security, governance |

## Issue triage

Classify each actionable issue by type and priority:

- `type:bug`, `type:feature`, `type:docs`, `type:qa-rule`, `type:accessibility`, `type:security`.
- `P0`: data exposure, destructive behavior, or release-blocking security/correctness failure.
- `P1`: broken primary workflow, state corruption, export failure, or major accessibility blocker.
- `P2`: important but recoverable defect or incomplete secondary workflow.
- `P3`: polish, documentation, or low-risk enhancement.

Ask for a minimal reproduction, environment, expected/observed behavior, and evidence. Close reports that contain no reproducible product defect only after explaining why and pointing to a suitable discussion path.

## Pull request review

Review in this order:

1. Scope and user impact.
2. Privacy, security, and licensing boundary.
3. Domain and state correctness.
4. Shared runtime and deterministic QA contracts.
5. Keyboard, focus, reduced motion, and responsive behavior.
6. Tests, documentation, and migration notes.

Generated summaries or code suggestions never replace maintainer review. Every merged change must be attributable to a human-approved pull request or an emergency security procedure.

## Release workflow

1. Confirm the release milestone contains only intended changes.
2. Run `npm ci`, `npm run typecheck`, and `npm run build`.
3. Run browser acceptance and offline checks for affected behavior.
4. Update `CHANGELOG.md`, supported versions, screenshots, and execution evidence.
5. Tag the exact reviewed commit using semantic versioning.
6. Publish release notes with changes, fixes, limitations, validation, and migration impact.
7. Monitor new issues and dependency alerts after release.

## Automation boundary

Automation may classify issues, summarize diffs, propose regression tests, compare manifests, draft release notes, and surface security-relevant patterns. It must not merge, approve checkpoints, disclose vulnerabilities, modify baselines, publish releases, or communicate externally without maintainer review.
