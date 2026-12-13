---
"custom-skills": minor
---

Add Azure Architecture and Assurance, Software Architecture, Engineering Delivery, and Agent Development and MCP plugin packages using the existing Claude Code and Codex marketplace publishing process. The publisher validates complete assets, measures review diffs and waits for each generated PR to merge before publishing the next package. Existing Security and Compliance skills are unchanged, with a patch version for the shared builder.

Azure and Engineering Delivery start with clearly documented foundation releases; a subsequent 0.2.0 release adds their remaining skills so each publication fits the review limit. Merge the marketplace validator update before this source release. Standalone skills remain supported, and the local sync updates only already installed plugins.
