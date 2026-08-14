# Security policy

DeviceStage is a local-first browser application. It has no backend, authentication, telemetry, remote AI, or intentional cross-origin data transfer. Imported screenshots and manifests, IndexedDB records, and generated review artifacts remain on the user's device.

## Supported versions

| Version | Supported |
| --- | --- |
| `1.0.x` | Yes |
| `< 1.0` | No |

The default branch and the latest tagged release receive security fixes. Support may expand when additional release lines exist.

## Reporting a vulnerability

Use GitHub's private vulnerability reporting flow: open the repository's **Security** tab and select **Report a vulnerability**. Do not disclose exploit details in a public issue.

Include:

- affected version or commit;
- reproduction steps and prerequisites;
- expected and observed behavior;
- potential impact on local files, browser storage, exports, service-worker caching, or dependencies;
- a minimal proof of concept when safe;
- any proposed mitigation.

If private vulnerability reporting is temporarily unavailable, open a public issue containing no sensitive or exploit details and request a private maintainer contact channel.

## Response targets

- Initial acknowledgement target: 5 business days.
- Triage and severity target: 10 business days.
- Fix timing depends on impact, reproducibility, and release risk.

These are project targets, not service-level guarantees. The maintainer will coordinate disclosure timing with the reporter and credit contributors who want public attribution.

## Security boundary

DeviceStage's deterministic QA rules are not a security scanner and do not certify real iOS, Android, browser, or application security. Security reports should concern DeviceStage itself or its authorized dependencies and demo assets. Do not use this project to test repositories, services, devices, or accounts without authorization.
