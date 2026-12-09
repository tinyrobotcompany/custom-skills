# ADR 0001: Distribute generated plugins through a separate GitHub marketplace

Date: 2026-12-04. Status: implemented for review; activation awaits the owner-approved PR merges and credentials.

## Context and decision

Simon requested a marketplace under tinyrobotcompany and automatic transfer when plugin changes merge to custom-skills main. The existing top-level skills remain authoritative. The public tinyrobotcompany/plugins repository holds generated, self-contained packages and native Claude Code and Codex catalogs. Markdown and JSON are the runtime format; Node.js 22 standard-library code and POSIX shell build and validate them. No hosted service or MCP server is necessary for these three skills.

GitHub Actions waits for CI Required and Security Audit Required from GitHub Actions on the exact current source main commit. A GitHub App installation token scoped to plugins creates a branch and pull request. Simon explicitly approves every merge; automation never merges or writes main. This preserves the required PR checkpoint while automating transfer.

Package provenance records the source repository ID, full commit SHA and SHA-256 content digest. Identical content is a no-op; changed content requires a greater plugin version. Existing update PRs are reused without retriggering review. An unexpected existing branch or changed destination baseline fails closed.

## Options considered

- Keep individual skills only: simplest, but lacks grouped host installation and distribution.
- Keep both catalogs in custom-skills: fewer repositories, but exposes unrelated development content and ties distribution to the source catalog layout.
- Generate packages into plugins (chosen): one source of truth, independently reviewable distribution; costs a second PR and small maintenance surface.
- Push generated packages directly to main: conflicts with the owner's PR-only rule.
- Use the source GITHUB_TOKEN across repositories: insufficient cross-repository authority; the scoped App avoids a long-lived personal publication token.

## Consequences and recovery

The initial marketplace catalog is empty until the first generated update PR merges. GitHub App setup is a one-time owner action. Source plugin versions and repository release versions are separate. Updating a marketplace does not force-update every user's installed plugin.

Fix package issues in custom-skills, bump the plugin version and merge the correction after review. Do not edit generated skill files in plugins. Do not lower versions to roll back: restore the desired content under a new higher version. Closed update PRs are not reopened automatically; investigate before an owner-approved retry. No paid service or Azure resource is created by this design.

## Validation and review triggers

Offline tests cover content copying, host manifests, checks gating, version ordering, path restrictions, retries, provenance, staged snapshots and release recovery. Live cross-repository transfer remains unverified until credentials and both bootstrap PRs are merged. Revisit this decision when adding plugins with executable hooks, MCP credentials, binary assets or independent release cadence.
