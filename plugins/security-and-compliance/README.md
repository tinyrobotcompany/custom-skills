# Security and Compliance

Three independently callable assessments, packaged together for Claude Code and Codex:

- `ethical-hacking`: authorised security testing and evidence-based remediation.
- `gdpr-compliance-review`: privacy, processing, rights and accountability reviews.
- `eu-ai-act-compliance-review`: AI-system classification and applicable obligations.

Each skill retains its complete reference material and scope rules. A security assessment does not establish legal compliance, and these reviews are not certification. Current legal sources must be checked during each assessment; this package does not freeze legal conclusions at its release date.

## Build and installation

From the custom-skills repository, run:

```sh
node scripts/build-security-plugin.mjs
```

The command prints the absolute path of a fresh local marketplace under `.artifacts/`. Its `security-and-compliance/` subdirectory is the self-contained plugin. Older builds are preserved. Rebuild after changing source skills; existing installed copies do not automatically follow source edits. Bump `plugins/security-and-compliance/plugin.json`'s version before distributing an updated release.

For Claude Code, load the generated plugin for a development session:

```sh
claude --plugin-dir /absolute/path/to/generated-marketplace/security-and-compliance
```

Or add the generated marketplace in Claude Code and install it:

```text
/plugin marketplace add /absolute/path/to/generated-marketplace
/plugin install security-and-compliance@tinyrobot-security-compliance
```

For Codex, register the generated marketplace:

```sh
codex plugin marketplace add /absolute/path/to/generated-marketplace
```

Then select `security-and-compliance` from that marketplace in the plugin browser. Client installation interfaces can vary by version. Start a fresh session and confirm all three skills are available. Invoke them from the host's skill picker; Claude Code also exposes `/security-and-compliance:ethical-hacking` and the corresponding names for the other two skills.

The build contains portable `plugin.json`, native Claude and Codex compatibility manifests, the three skills and references, README and licence. It does not install itself, modify global instructions, connect accounts or bundle MCP servers. The existing individual-skill installation remains supported; if both are enabled, the host may show the standalone and namespaced plugin copies. Choose the plugin or the standalone copies in host settings to avoid duplicate discovery.

The host must provide source browsing and whatever repository or testing tools the assessment requires. Missing tools or authorisation remain explicit assessment limitations; installing this package grants no active-testing authority.

## Packaging decision

The existing top-level skill folders remain the authoritative sources. A small Node build copies them into the standard `skills/` layout and emits a marketplace for each host. Generated packages stay in ignored `.artifacts/`; no hand-maintained duplicate skill text or out-of-package symlinks are needed. This source directory contains metadata, not an installable plugin; install the generated package.

No new combined assessment skill is introduced: select the assessment you need, or request all three with an explicit scope. The user's existing engineering rules continue to govern remediation work.

## Validation

```sh
node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-include=scripts/build-security-plugin.mjs scripts/tests/build-security-plugin.test.mjs
claude plugin validate --strict /absolute/path/to/generated-marketplace/security-and-compliance
```

Offline package tests verify complete source preservation, host metadata and isolation of successive builds. Manifest validation is not proof of end-to-end assessment behaviour in either assistant. Runtime smoke checks should confirm discovery, reference loading and bounded assessment behaviour separately in Claude Code and Codex.

Format references (consulted 2026-12-03):

- https://developers.openai.com/plugins/build/plugins
- https://code.claude.com/docs/en/plugins/manifest-reference
