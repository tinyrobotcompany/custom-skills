# Plugin publishing operations

The source of truth is custom-skills. Distribution is https://github.com/tinyrobotcompany/plugins. The first package is security-and-compliance; it contains the three complete security/privacy/AI Act skill directories. Generated native manifests make the same content installable in Claude Code and Codex.

## Activation order

1. Review and merge the plugins bootstrap PR with Simon's explicit permission. Its trusted base has no review workflow, so it requires human review; do not claim an automated Codex review of that bootstrap.
2. Configure secrets before merging the source publishing PR. In plugins, configure OPENAI_API_KEY for the single Codex Review. In both repositories, configure REPO_ADMIN_TOKEN with repository Administration write for the strict ruleset workflow. Never put credential values in a PR, file or log.
3. Create a GitHub App owned by tinyrobotcompany, with repository Contents: read/write and Pull requests: read/write (Metadata read is implicit). Disable its webhook; it needs no callback or hosted service. Install it on plugins only. Store its private key as the custom-skills Actions secret PLUGIN_PUBLISH_APP_PRIVATE_KEY. Store its client ID as PLUGIN_PUBLISH_CLIENT_ID, either as an Actions variable or as a secret; the client ID is not secret, and the workflow reads either. The action requests a short-lived installation token for plugins only. Keep the private key in an approved secret store and rotate it there.
4. Review and explicitly approve the source PR merge. That main push starts CI, security and publication automatically. Publication waits for successful source validation, then opens a generated marketplace update PR. Review and separately approve that PR's merge.
5. Read back the live main rulesets and verify exactly the five required checks. Committed configuration alone is not enforcement. Missing credentials fail visibly rather than bypassing a control.

An owner or administrator must supply credentials. The agent must not read an existing secret value or use a personal login token as an undocumented substitute. No GitHub Environment is required.

## Routine changes

Edit the authoritative skill or plugin metadata in a custom-skills branch/worktree. Increase plugins/security-and-compliance/plugin.json version for any packaged content change; CI enforces this. Add a custom-skills changeset. Run sh scripts/test.sh and sh scripts/security.sh; open a PR. After its approved merge, the publisher builds from that exact main checkout and creates the destination PR with a plugins changeset, catalogs and provenance.json.

The destination validates the content digest, full skill set, both host manifests and catalog agreement. Strict up-to-date main checks prevent an older prepared package passing against a newer merged version. The generated PR must pass checks and receive Simon's merge permission. This repository marketplace is independently distributed; it is not an official OpenAI or Anthropic directory listing.

## Failure and retry

Missing app credentials, denied access, failed/timed-out source checks, stale source main, changed destination main, unexpected existing branches, invalid paths or a missing version increase stop publication. Inspect the failed step. Do not manually rerun workflows without Simon's permission. Once a PR exists for a source SHA, a repeat returns it only if it is open and its head is exactly what the publisher would create now: a single commit whose parent is the current destination main and that changes precisely the planned files (compared by Git blob hash), removes the planned deletions and changes nothing else. A merged or closed PR for the SHA, several PRs, an older base or any difference stops publication; after opening a PR the publisher also confirms its head is the commit it checked; it is never reopened or overwritten. If a failure happens after branch creation but before PR creation, a permitted retry reuses the branch under the same file-by-file check. The publisher also refuses a package missing `plugin.json`, either host manifest, `README.md` or `LICENSE`, or whose host manifests disagree with `plugin.json` on name, version, description or skills path.

A release waits for CI and security on current main, tags that exact commit, and uses all new changeset notes. Retrying after tag creation reuses the tag. Already published releases are reused. Publication and release jobs are serialized separately. On each machine, `scripts/sync-local.sh` keeps a plugin that is already installed in Codex or Claude at the version custom-skills `main` declares, refreshing it from this marketplace (see the README). It never installs a plugin that is not installed.

## Reference patterns inspected

Controls follow the global engineering model, with the single trusted-base Codex review copied from custom-skills main 6a2f684ebe0f0ea8b33d7198bde080e38525f484. Inspected reference blobs: Waveform_One .githooks/pre-commit 8ca7694369e31c9b4673e1710fd6e1acf122e0ab and scripts/test.sh 56d801a34d2f6d154084cc4ce5e78dd206ecacd3; Voxa scripts/setup-hooks.sh 0232d1fdeacb610d502e27cf6ee73378601fbd30; project-template PR workflow 8f4e99b41a2a563a008b08e9e23a56526ae80f42. Legacy Python, floating actions and weaker ruleset settings were not adopted.

## Verified upstream contracts (2026-12-05)

The publisher pins create-github-app-token v3 at f418cff399f7aef4c2f0ad47e25ca7a6abbdd6fc. Its [action.yml at that exact commit](https://github.com/actions/create-github-app-token/blob/f418cff399f7aef4c2f0ad47e25ca7a6abbdd6fc/action.yml) declares `client-id` and marks `app-id` deprecated with the instruction `Use 'client-id' instead.` Therefore PLUGIN_PUBLISH_CLIENT_ID is intentionally the GitHub App client ID. Advice for older action versions must not be applied to this v3 pin. The offline input snapshot records the commit, upstream action.yml SHA-256 and declared inputs. Tests check the actual workflow against that contract and reject unsupported keys, a changed pin without an updated snapshot, and widened repository scope.

OpenAI's [Marketplace metadata documentation](https://developers.openai.com/plugins/build/plugins#marketplace-metadata) explicitly requires policy.installation, policy.authentication and category. It defines authentication as the timing of authentication, on install or first use; it does not declare an account connection. The catalogs use the documented ON_INSTALL value. This package contains only skills and manifests: no mcp.json, .mcp.json, .app.json or authentication configuration. Build and destination-catalog tests cover that distinction. Omitting the required policy field or inventing a NONE enum would contradict the documented contract. The earlier real-client installation smoke test loaded all three skills without an account connection.

The organization Actions policy allowing pull_request_target is now active only for .github/workflows/codex-pr-review.yaml in custom-skills and plugins (policy 23900). A real review completed against source head 277fe4061b6e5d7202bc5d9aa3c408248e1724bb. Its two findings are addressed by the version-specific evidence and regression checks above; its failed check is not being overridden or dismissed. Every subsequent pushed head still requires its own successful review.

Publication and release wait up to 25 minutes for source validation, within a 35-minute job timeout. Each runner rechecks the exact source SHA and CI/security results immediately before creating a branch/PR or tag/release. These API checks reduce the race window; GitHub does not provide an atomic transaction across source-main validation and destination writes. A later source push can still supersede an artifact after its final check.
