---
"custom-skills": patch
---

Add staged-snapshot hooks, shared local/CI validation, security checks, strict main-protection configuration and tested exact-commit releases. Run `sh scripts/setup-hooks.sh` once per clone; configure OPENAI_API_KEY and REPO_ADMIN_TOKEN before activation. Release writes recheck current main and validation, with enough polling time for upstream checks. This extracts the delivery foundation from PR #21; plugin publication remains in that PR.

Bootstrap metadata checks can run before their workflow exists on main; later PRs use the base policy script. No required check is removed.

Reject changesets whose package name does not match the repository, including malformed or multiple-package frontmatter, before validation or release.

Create the release and its new tag through one GitHub release request, avoiding a separate tag left behind when source main advances before release publication.
