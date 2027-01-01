# Skills Catalog

Updated: 2026-12-17

## Grouped Skills

### architecture-design
- `api-design` (subdomain: `api`)
- `app-design-principles` (subdomain: `application-design`)
- `application-architecture-patterns` (subdomain: `application-design`)
- `architecture-decision-records` (subdomain: `decision-records`)
- `clean-architecture` (subdomain: `application-design`)
- `clean-code` (subdomain: `application-design`)
- `domain-modeling` (subdomain: `application-design`)
- `non-functional-requirements` (subdomain: `application-design`)
- `twelve-factor-app` (subdomain: `cloud-native`)

### azure
- `azure-architecture` (subdomain: `platform-architecture`)
- `azure-landing-zone` (subdomain: `landing-zone`)
- `azure-mcp` (subdomain: `operations`)
- `azure-networking` (subdomain: `networking`)
- `azure-security-best-practices` (subdomain: `security-assurance`)
- `azure-well-architected-framework` (subdomain: `well-architected`)

### agents-mcp
- `mcp-servers` (subdomain: `mcp-integration`)
- `microsoft-agent-framework-mcp` (subdomain: `agent-framework-mcp`)
- `microsoft-agent-framework` (subdomain: `agent-framework`)

### github
- `gh-project-ops` (subdomain: `github-operations`)
- `github-mcp` (subdomain: `github-operations`)
- `repository-bootstrap` (subdomain: `repository-controls`)

### engineering-practice
- `agile-delivery` (subdomain: `delivery-quality`)
- `branch-discipline` (subdomain: `delivery-quality`)
- `plan` (subdomain: `planning`)
- `plan-intake` (subdomain: `planning`)
- `production-incident-root-cause` (subdomain: not declared in skill metadata)
- `pull-request-review` (subdomain: `delivery-quality`)
- `test-design-review` (subdomain: `delivery-quality`)
- `test-driven-development` (subdomain: `delivery-quality`)

### general
- `assurance-engineering` (subdomain: `security-assurance`)

### compliance

- `gdpr-compliance-review` (subdomain: `data-protection`)
- `eu-ai-act-compliance-review` (subdomain: `artificial-intelligence`)

### design

- `ui-ux-design` (subdomain: `ui-ux`)

### security

- `ethical-hacking` (subdomain: `application-security`)

## Plugin bundles

The same standalone skills are also prepared as generated plugins for Claude Code and Codex:

| Bundle | Source metadata and membership |
| --- | --- |
| Security and Compliance | [Package instructions](plugins/security-and-compliance/README.md) |
| Azure Architecture and Assurance | [Package instructions](plugins/azure-architecture-and-assurance/README.md) |
| Software Architecture | [Package instructions](plugins/software-architecture/README.md) |
| Engineering Delivery | [Package instructions](plugins/engineering-delivery/README.md) |
| Agent Development and MCP | [Package instructions](plugins/agent-development-and-mcp/README.md) |

Azure and Engineering Delivery now declare their full 0.2.x bundles after the foundation releases. Marketplace availability follows publication; this source catalog does not claim installation. UI/UX remains standalone. AGENTS.md routing and CLAUDE.md's import continue to cover the same skill names.

## Notes

- Metadata is stored in each skill frontmatter under `metadata.category`, `metadata.subdomain`, and `metadata.owner`.
- This catalog can be regenerated after adding or renaming skills.
- Keep this inventory and the skill routing table in `global-instructions/AGENTS.md` aligned with every top-level `SKILL.md`. `global-instructions/CLAUDE.md` imports the shared instructions, including that complete routing table.
