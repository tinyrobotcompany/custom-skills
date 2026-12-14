---
name: branch-discipline
description: "Enforce strict git hygiene before any code change in repository work: sync local main to origin/main, create a new branch from synced main, create and use a dedicated worktree for that branch, and avoid editing from the primary repository checkout. Use whenever implementing a feature/fix, opening a PR, or addressing review comments."
metadata:
  category: engineering-practice
  subdomain: delivery-quality
  owner: custom
---

# Branch Discipline

## Mandatory Workflow

Run these steps in order before editing code:

1. Confirm current repository state (`git status --short --branch`).
2. Fetch and prune remotes (`git fetch origin --prune`).
3. Switch to `main` and fast-forward only (`git switch main && git merge --ff-only origin/main`).
4. Create a new branch from synced `main`.
5. Create a dedicated worktree for that new branch.
6. Perform all edits, tests, commits, and pushes from that worktree path.

## Hard Rules

- Never implement feature/fix changes directly from the primary repository checkout when a worktree is required.
- Never skip sync of local `main` with `origin/main` before creating a branch.
- Never use `--no-verify`.
- Never merge without explicit user permission.
- Never trigger pipelines manually without explicit user permission.

## When the Request Conflicts With These Rules

If the request names a branch, base or location that breaks these rules (for example an invalid branch name, a stale base branch, or a worktree outside `.worktrees/`), do not silently comply and do not silently substitute the compliant choice. Name each departure, propose the compliant alternative, and ask the owner to decide before creating anything.

## Required Operator Confirmation

Before first code edit in a task, explicitly report:

- Synced `main` SHA (local and remote, both values)
- New branch name
- Worktree absolute path

## If Blocked

If a required step fails (permissions, lock, network), or the worktree holds changes you cannot account for, stop and report:

1. Which exact step failed, or what you found
2. The command/error
3. The smallest safe next action

Stopping does not mean leaving out the plan. Still give the exact commands you would run once the owner answers (sync, branch name, worktree path and the report above), marked as not yet run.

## Completion Checklist

Before final response, verify and report:

1. Work was done from the declared worktree path
2. Branch is not `main`
3. Local `main` remains aligned to `origin/main` (or state why not)

## Cross-Skill Standards

Read and apply `references/cross-skill-standards.md` for:

- Evidence quality rubric (`Verified`, `Derived`, `Assumption`)
- Context-budget/loading policy
- Anti-pattern and handoff rules
- Source freshness policy
- Minimum output additions for non-trivial responses
