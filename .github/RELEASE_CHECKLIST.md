# Release checklist

## Scope

- [ ] Milestone and changelog contain only intended changes.
- [ ] Version in `package.json` and `package-lock.json` matches the tag.
- [ ] License, third-party notices, supported versions, and roadmap are current.
- [ ] No credentials, private data, customer files, or unlicensed assets are present.

## Verification

- [ ] `npm ci`
- [ ] `npm run typecheck`
- [ ] `npm run build`
- [ ] Browser acceptance passes with zero captured console errors.
- [ ] Production offline smoke check passes.
- [ ] CI passes from a clean GitHub-hosted runner.
- [ ] Screenshots and `EXECUTION_EVIDENCE.md` match the release commit.

## Publish

- [ ] Review the exact commit and release notes.
- [ ] Create an annotated semantic-version tag.
- [ ] Publish the release from the tagged commit.
- [ ] Verify source archives, links, issue templates, and private vulnerability reporting.
- [ ] Monitor issues, dependency alerts, and CI after publication.
