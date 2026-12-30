# S8 repository readiness

For custom-skills #68 and #69. Align global §2.1 and Switchboard RSU2 before using the public path.

- SRP1 Ask for GitHub owner/name in the Plan tab. Show public as the default for new repositories. Record the choice before creation. Never infer consent from an omitted or conflicting answer. Leave existing repositories and pinned workflow copies unchanged.
- SRP2 Check account, destination, permissions and support for required protection before creation. Before reporting ready, probe the exact repository name. An existing repository or ambiguous result pauses setup. A 404 alone may hide a private repository, so require access to the namespace and private repositories. If eligibility is unknown or access is missing, pause with a Plan tab action. Only a brand-new empty repository with confirmed visibility may receive one initial main commit containing the standard foundation and controls. Never change visibility or repeat the initial push.
- SRP3 After creation and before that push, verify access to the required secret names OPENAI_API_KEY and REPO_ADMIN_TOKEN. Never request, read or store values. If a prerequisite is missing or cannot be verified, show the next action in the Plan tab and pause. On resume, inspect actual progress and repeat the checks.
- SRP4 For a project already at S8, verify the recorded repository and visibility decision. Resume the existing setup PR without recreating the repository. Preserve prior approvals. If an earlier answer conflicts with the public repository, require explicit confirmation in the Plan tab before proceeding.
- SRP5 Require protected main, all five required checks and the verified setup PR merge for A4. Only SRP6 can waive requirements. Private repositories retain full protection. A missing or failed check keeps S8 open.

- SRP6 Only for the resumed new-project plan (repository.isNew remains true) for public tinyrobotcompany/game-1 (1512318656), setup PR #2 at ad6ffbbf97e00b7b03197051cf5abdeeaad82ba7, Simon may explicitly accept unprotected main and absent Codex Review in the Plan tab. Record his dated decision and both exceptions separately from the four successful checks. Recheck the scope, files, checks and Simon’s merge at A4. Never infer consent from public visibility or allow this for creation or push.

## Checkpoint

With offline GitHub fixtures, verify a new public project pauses before its first push and resumes once ready. Verify a game-1-shaped plan reaches the protection check without a second push and stays blocked until protection and checks pass. Never use a real project for automated tests.
