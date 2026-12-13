---
name: gh-project-ops
description: Use this skill for GitHub Project board manipulation. Includes mandatory authentication and scope preflight steps before running gh project commands.
metadata:
  category: github
  subdomain: github-operations
  owner: custom
---

# gh-project-ops

Use this skill for GitHub Project inspection and authorized board changes.

## Mandatory preflight (always run first)

1) Check auth:
`gh auth status -h github.com`

2) If not logged in / token invalid:
`gh auth login -h github.com`

3) Identify the requested project owner and whether the operation is read-only or a write. Use `--owner @me` only for the authenticated user's projects; use the requested organization or account otherwise.

## Read-only operations

For list/view/inspection, check access with `gh project list --owner <owner>`. If it reports a missing read scope, request only:

`gh auth refresh -h github.com -s read:project`

Re-run the read operation and proceed only when it succeeds. Do not request write access for inspection. If authentication is supplied through an environment token that cannot be refreshed, ask the owner for a suitably scoped credential; never print its value.

## Write operations

Request write scope only when the user has explicitly requested a write operation and the target project/item and intended mutation are confirmed. If the existing credential lacks the necessary scope, request:

`gh auth refresh -h github.com -s project`

Recheck authentication and project access, then perform only the authorized mutation. Read access alone does not establish write access. Having a write-capable credential does not authorize unrelated changes.

GitHub documents `read:project` as read-only and `project` as read/write in its [OAuth scope reference](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps), checked 2026-12-10.

## Cross-Skill Standards

Read and apply `references/cross-skill-standards.md` for:

- Evidence quality rubric (`Verified`, `Derived`, `Assumption`)
- Context-budget/loading policy
- Anti-pattern and handoff rules
- Source freshness policy
- Minimum output additions for non-trivial responses
