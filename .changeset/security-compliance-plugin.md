---
"custom-skills": minor
---

Package ethical hacking, GDPR and EU AI Act review skills together as Security and Compliance for Claude Code and Codex. Build a self-contained local plugin and marketplace from the existing skills with `node scripts/build-security-plugin.mjs`; individual skill installations remain available. No account connections or global instruction changes are made by the build.

Add staged-snapshot hooks, shared Node 22 validation, security scanning, strict required-check configuration and changeset-based releases. Validated main pushes prepare an update PR in tinyrobotcompany/plugins. Activation requires PLUGIN_PUBLISH_CLIENT_ID, PLUGIN_PUBLISH_APP_PRIVATE_KEY and REPO_ADMIN_TOKEN; the destination also needs OPENAI_API_KEY. Each marketplace merge still requires the owner's approval.

Validate the publisher against its pinned GitHub App action input contract and verify that the required Codex authentication-timing policy does not bundle account integrations. Setup uses the v3 client ID input, as documented upstream.

Reject incomplete skill bundles before publication, repair missing or stale catalog entries even when the package content is unchanged, and remove temporary staged-diff files after security scans, including failure paths.

Repair missing or invalid provenance for unchanged packages, preserving valid source history. Local builds now check the same required reference list as publication before creating an installable marketplace.

Recheck source main and validation before publication and release writes, and allow slow CI/security checks to finish within their configured timeouts.
