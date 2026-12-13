# Engineering Delivery

Branch discipline, clean code, TDD, reviews, repository setup, GitHub operations and incident diagnosis.

## Included skills

- `branch-discipline`
- `clean-code`
- `test-driven-development`
- `gh-project-ops`
- `github-mcp`
- `production-incident-root-cause`
- `pull-request-review`
- `repository-bootstrap`

The 0.2.x release line completes the bundle by adding clean-code and test-driven-development to the six workflow skills published in 0.1.x. Foundation and completion publications use the same publishing procedure; splitting keeps each complete review diff below the limit. The bundled plugin.json records the exact patch version. The standalone skills remain supported and all existing engineering requirements still apply.

Each skill retains its complete references and available agent metadata. Top-level skill directories in custom-skills remain authoritative. This directory contains source metadata, not an installable package.

## Build and installation

Build a fresh local marketplace with:

```sh
node scripts/build-security-plugin.mjs engineering-delivery
```

The command prints a new directory under .artifacts; its engineering-delivery/ subdirectory is the self-contained plugin. Older builds are preserved. For a Claude development session, use `claude --plugin-dir /absolute/path/to/output/engineering-delivery`. For Codex, add the printed directory with `codex plugin marketplace add /absolute/path/to/output` and select the plugin from that marketplace.

After the reviewed source release publishes to tinyrobotcompany/plugins, install from the shared marketplace:

```text
/plugin marketplace add tinyrobotcompany/plugins
/plugin install engineering-delivery@tinyrobot-plugins
```

For Codex CLI:

```sh
codex plugin marketplace add tinyrobotcompany/plugins
codex plugin add engineering-delivery@tinyrobot-plugins
```

Restart the host and verify all listed skills and their references are available. Choose either standalone or plugin copies in host settings to avoid duplicate discovery. The local sync script updates already installed plugins only; this build does not install anything.

## Scope and validation

This package contains skills and metadata, not MCP servers, executable hooks, account connections or credentials. The host must provide any required tools. Existing user and repository instructions, authorization requirements and merge/deployment approvals continue to apply.

Offline tests compare every packaged asset with its source and verify both host manifests, publication paths and provenance. Runtime discovery and reference loading must be checked separately after installation; a successful build is not a claim of host verification. Change content in custom-skills, bump this plugin's version and add a changeset. Publication uses the existing exact-main validation, scoped GitHub App, reviewed destination PR and approved auto-merge process.
