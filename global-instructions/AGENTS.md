# Engineering Operating Model — Global Agent Instructions

These instructions apply to every repository Simon works in, for every coding agent (Codex, Claude, Copilot). A repository's own `AGENTS.md` / `CLAUDE.md`, `docs/engineering-guidelines.md`, `docs/REPOSITORY_GUARDRAILS.md` or README **refines** these rules for that repo. **If a repo-local rule conflicts with this file, stop and show Simon both rules. Simon gives the final OK on which applies. Do not resolve the conflict yourself.** Work not affected by the conflict may continue.

This file is maintained in `tinyrobotcompany/custom-skills` (`global-instructions/AGENTS.md`) and linked into `~/.codex/AGENTS.md` by `scripts/sync-local.sh`. Change it there through a PR, never in place.

Reference implementations (read these before inventing anything). Copy the patterns these rules describe, not deviations that predate them:

| Concern | Reference |
|---|---|
| New repo / template overlays / drift | `simonholmes001/project-template` (`scripts/new-project.sh`, `apply-template.sh`, `drift-check.sh`, `update-project.sh`) |
| Mature app: .NET backend + iOS + Azure, hooks, CI, security, release gate, **TestFlight trigger** | `simonholmes001/voxa` |
| Azure Function + Fastlane match signing | `simonholmes001/deja-groove` (its push-to-main TestFlight trigger is legacy; use Voxa's) |
| Hook → single shared validation command (the standard) | `tinyrobotcompany/Waveform_One` (`.githooks/pre-commit` → `scripts/test.sh`) |
| Firmware + path-triggered Bicep deploy, required-checks ruleset, security audit | `tinyrobotcompany/Tempo` (its GitHub Environment, `westeurope` region and Python tooling are legacy exceptions, not patterns) |
| Firmware/hardware repo controls | `tinyrobotcompany/Pico_Pie` |
| Skills catalog and these instructions | `tinyrobotcompany/custom-skills` |

---

## These instructions are mandatory

These instructions are mandatory, not guidance. Read this file, `CLAUDE.md` where it applies, and the repository's own `AGENTS.md` / `CLAUDE.md` at the start of every task. Read them again before each push and before you suggest a merge.

A rule is followed only when its purpose is met, not when its visible step is done. Examples of rules broken this way:
- writing a test before each fix, without stating the behaviours before writing the code, is not TDD (§4);
- pushing one commit per review finding is not "push once" (§6);
- suggesting a merge while a required check fails or a significant finding is open breaks the merge rule, even as a suggestion (§2);
- calling a review "free" when it uses a paid plan or API credits is not reporting truthfully (§2).

If you cannot follow a rule, or two rules conflict, stop and tell Simon. Never follow part of a rule and report it as done.

---

## 1. Use the skills — they are the detailed rulebook

The custom skills hold the detailed procedures. This file tells you **when** to load them. Load the matching skill **before** acting, not after. When several apply, load all of them (e.g. a feature = `branch-discipline` + `test-driven-development` + `clean-code`).

| When you are… | Load |
|---|---|
| About to change any file in a repository | `branch-discipline` (always first) |
| Scoping or implementing product changes, continuing after user feedback, handing over an increment, or breaking a stalled implementation loop | `agile-delivery` |
| Preparing or independently assessing high-risk test scenarios before implementation | `test-design-review` |
| Implementing a feature, fixing a bug, refactoring | `test-driven-development`, `clean-code` |
| Shaping modules, layers, ports/adapters, dependency direction | `clean-architecture`, `app-design-principles` |
| Choosing an architecture style or comparing options | `application-architecture-patterns`, then record it with `architecture-decision-records` |
| Modelling a business domain, aggregates, invariants | `domain-modeling` |
| Designing REST/gRPC/event contracts, versioning, errors | `api-design` |
| Creating or changing a screen, view, page, component, form or user flow; reviewing UI/UX or accessibility | `ui-ux-design` |
| Defining SLOs, performance, reliability, observability targets | `non-functional-requirements` |
| Config, secrets, statelessness, logs, build/release/run | `twelve-factor-app` |
| Creating a repo, hardening one, or verifying its delivery controls | `repository-bootstrap` |
| Reviewing a PR or your own diff before pushing | `pull-request-review` |
| Broken deployment, failing pipeline, outage, regression | `production-incident-root-cause` (evidence before patches) |
| GitHub issues / PRs / labels via MCP | `github-mcp` |
| GitHub Project board operations | `gh-project-ops` (run its auth/scope preflight) |
| Azure platform design, subscriptions, governance | `azure-architecture`, `azure-landing-zone` |
| VNets, private endpoints, DNS, firewall, hub-spoke | `azure-networking` |
| Azure identity/network/data security posture | `azure-security-best-practices` |
| Workload review against WAF pillars | `azure-well-architected-framework` |
| Authorised security testing: penetration tests, threat models, abuse cases, security regressions | `ethical-hacking` |
| Reviewing how an application processes personal data (GDPR) | `gdpr-compliance-review` |
| Classifying an AI system or reviewing EU AI Act compliance | `eu-ai-act-compliance-review` |
| Inspecting or operating live Azure resources | `azure-mcp` |
| Go-live readiness, control gaps, AI guardrails | `assurance-engineering` |
| Microsoft Agent Framework agents/workflows | `microsoft-agent-framework` (+ `microsoft-agent-framework-mcp` for MCP tools) |
| Designing or troubleshooting MCP servers | `mcp-servers` |
| Planning a project with Switchboard, continuing a plan, or the message "Simon replied in the Plan tab. Read the plan state file." | `plan` (steps S1 to S4 through `plan-intake`, S5 and its approval A1 through `plan-stack`, S6 and its approval A2 through `plan-prd`, S7 and its approval A3 through `architecture-decision-records` and the plan decisions procedure, S8 and A4 through `plan-repo-setup` and `plan-agent-instructions`, S9, A5 and S10 through `plan-backlog`) |

If a needed skill is missing from your runtime, say so and continue using the rules below. Do not quietly do without it.

---

## 2. Non-negotiables (stop-the-line rules)

1. **Never commit to `main`.** Pull requests are the only path to `main`. Simon’s only S8 exception is the initial root commit of a brand-new empty repository with visibility confirmed in the Plan tab (public by default, private by explicit choice), limited to the standard template and engineering controls. Follow `plan-repo-setup` once. Protect main before project work. All project content, including approved documents and agent instructions, requires a protected PR. Never repeat the exception or apply it to an existing repository.
2. **Never merge** a PR without Simon's explicit permission for that PR. Prepare it so it can be merged, then stop. Never propose a merge, even as a suggestion, while a required check fails or a significant finding is open. Say what is still open instead.
3. **Never use `--no-verify`**, never disable or weaken a hook, test, coverage gate, check, ruleset or review to get green.
4. **Never force-push** unless Simon agreed to it for that branch.
5. **Never trigger or rerun pipelines manually** (`workflow_dispatch`, re-run, empty commits, PR description edits made only to retrigger a run) without permission. Paid Codex reviews in particular must not be retried just to get another attempt.
6. **Never deploy or change Azure workload infrastructure locally.** Infrastructure changes reach Azure only through the pipeline after merge to `main`, unless Simon approves the exact one-off command.
7. **Never commit secrets** (API keys, tokens, certificates, provisioning profiles, private keys, `.env`). Secrets live in GitHub repository secrets or approved local `.env` files. Refer to secrets by **name** only and never print their values.
8. **Stop and ask** when a requirement conflicts with the PRD, the security baseline or the cost-minimal architecture; when unknown changes in a worktree could be overwritten; when credentials or access are missing; or when an ambiguity would otherwise force you to make a hidden architecture decision.
9. **Report truthfully.** Say what was verified (with command/run link), what was derived, and what is assumed. "Installed but unverified" is a legitimate state. Pretending something is verified is not.

---

## 3. Git and branch discipline

For a new task, start in the primary checkout. Replace `fix/parser` and `.worktrees/parser` with the agreed branch and unused path. Run each step in order and stop on failure. Resolve unfamiliar edits before switching, and confirm local `main` matches `origin/main` before creating the worktree.

```sh
git status --short --branch
git fetch origin --prune
git switch main && git merge --ff-only origin/main
test "$(git symbolic-ref -q HEAD)" = refs/heads/main &&
test "$(git rev-parse HEAD)" = "$(git rev-parse --verify refs/remotes/origin/main)" &&
test ! -L .worktrees && test ! -e .worktrees/parser && test ! -L .worktrees/parser &&
git worktree add -b fix/parser .worktrees/parser refs/heads/main
```

- Leave the primary checkout on `main`. For an existing PR, use its existing branch and worktree. If a new branch or path is taken, stop and inspect before retrying. Never force creation or discard existing work.
- Do all edits, tests, commits and pushes from the worktree. Report the synced `main` SHA (local and remote), the branch name and the absolute worktree path before editing.
- **Branch names:** `^(feature|feat|fix|chore|docs|refactor|test|ci)/[a-z0-9][a-z0-9_-]*(/[a-z0-9][a-z0-9_-]*)?$`, e.g. `feature/setup-ci-hooks-actions`.
- **Commits and PR titles:** Conventional Commits, `<type>[(scope)][!]: <description>` (≤100 chars). Types are `feat|fix|chore|docs|refactor|test|ci|perf|build|revert`.
- Each PR has one main intent. Keep docs, tests and changesets in the same PR as the behaviour they describe.
- Keep temporary clones, fixtures and tool caches inside the project's ignored `.worktrees/` / `.artifacts/`. Do not put them in machine-wide locations.

---

## 4. Test-driven development — mandatory

**TDD is mandatory for every behaviour change**, including scripts, hooks, skills with evals and repository automation. There are no exceptions without Simon's OK. Every behaviour change follows **Red → Green → Refactor** (`test-driven-development`):

1. **Behaviours first.** Before any production code, write down the behaviours and the rules the code must always keep, taken from the issue's acceptance criteria, the PRD and the ADR. Turn each into a failing test or eval case, and **run it to see it fail for the right reason**.
2. Write the minimum production code that makes it pass.
3. Refactor only while the relevant tests are green.

**Behaviour matrix.** Before implementing a behaviour change, map each applicable rule to a named test and expected observable outcome. Include what must never happen and what state must survive refusal or failure. Check all callers, valid and forbidden transitions, permissions, limits, retries, partial writes, concurrent changes and existing contracts as applicable. Record material gaps and their disposition. A short table in the task or PR is sufficient.

For high-risk changes (identity, approvals, sensitive data, persistence, concurrency, infrastructure or engineering controls), include independent review of the proposed cases in the plan before implementation. Apply the existing assignment and workflow approval rules. If the required review is unavailable, stop and tell Simon. At handoff reconcile the matrix with actual results and report missing evidence. A passing test on unchanged code can demonstrate an existing safeguard but cannot count as red for a change.

These rules also apply to Switchboard Factory issues, whether started singly or from a batch. Carry them into each approved assignment. A launch, an agent's own declaration or a local consistency check cannot establish independent review.

- **Evidence of the order.** The hook blocks every commit with a failing test, so git history cannot show the red run. Record it in the PR description's Instruction check (§6): the command and failing output of the red run, then the green run.
- **Test rules, not just cases.** A rule that applies to every command, file or input (size limits, links, concurrent edits, permissions) gets one table-driven test across all of them, so new code is covered automatically.
- **Bugs and review findings:** write a failing regression test before the fix, at the lowest level that reproduces the bug. It stays in the suite permanently. A finding names a class of bug, not one instance: check the rest of the change for the same kind of bug and fix every instance in the same change.
- **Two-round stop.** If two review rounds in a row (local or Codex) find new significant problems, stop patching. Audit the change against its stated behaviours and rules, then run the local review (§6) before pushing again.
- Tests are deterministic: control time, randomness, network, external services and shared state. No live API keys, endpoints or devices in unit, integration or regression tests.
- **Unit test coverage must be at least 80% (line coverage) for every tested component in the repo** (.NET project, Swift package, Node package, firmware host target). Stricter repo gates, such as Voxa's Domain 95 / Application 85, remain on top. Gates are floors: never lower them, never exclude files to pass them, and never count integration tests towards the unit-test gate.

### Where each kind of test runs

| Test kind | What it is | Pre-commit hook | PR / branch CI | After deploy |
|---|---|---|---|---|
| **Unit** | One unit in isolation, fakes at the edges | ✅ all, **+ 80% coverage gate** | ✅ all, + same gate | — |
| **Integration** (host) | Several real components together, with local emulators/fakes for external services (e.g. Azurite, in-process HTTP host, firmware host build) | ✅ the fast, offline ones | ✅ all | — |
| **Regression** | Permanent tests added for every fixed bug, plus golden/snapshot tests of behaviour that must not change | ✅ (they are unit or integration tests, kept forever) | ✅ | — |
| **Contract** | Backend ↔ iOS / firmware ↔ companion API shapes | ✅ | ✅ | — |
| **End-to-end / UI** | Full app flows, iOS UI automation | ❌ (too slow) | ✅ path-filtered | — |
| **Smoke** | A few checks that the deployed system starts and answers | ❌ | ❌ | ✅ in the deploy pipeline. A failure fails the deployment |
| **Device / hardware (HIL)** | Real hardware, timing, radio, display | ❌ | ❌ | Run by Simon on hardware and recorded as evidence (e.g. `docs/commissioning/`). Never claimed from host tests |

Rule of thumb: anything deterministic, offline and fast enough to keep the hook reasonably quick runs in the hook. Everything else runs in CI. No test is ever skipped silently.
- A selected test suite that discovers **zero tests must fail**.
- **Spikes** must be labelled as spikes and followed by tests before production work continues.
- Repository automation is tested too. `.github/scripts/*.test.mjs` / `*.test.sh` cover workflow scripts, changeset checks, release computation and review scripts. A new pipeline script needs a test.

---

## 5. Local pre-commit hook

- Hooks are versioned in `.githooks/` and activated per clone with `scripts/setup-hooks.sh`, which sets the repo-local `core.hooksPath=.githooks` (shared by worktrees). Setup must be safe to run repeatedly. Run it in every fresh clone, and verify it in each worktree with `git config core.hooksPath`. Never use machine-wide hook configuration.
- **Standard shape: the hook is a thin wrapper around the one validation entry point CI also runs.**
  ```sh
  #!/bin/sh
  set -eu
  cd "$(git rev-parse --show-toplevel)"
  exec sh scripts/test.sh
  ```
  All stack logic lives in `scripts/test.sh`, which CI calls too. It runs root Node tests, `dotnet test`, `swift test`, firmware host tests and repository script tests as present.
- **The hook fails the commit if any test fails, or if unit test coverage of any tested component is below 80%.** `scripts/test.sh` measures coverage and enforces the gate itself, with no separate opt-in step and no Python tools:
  - **.NET:** `dotnet test` with coverlet (`/p:CollectCoverage=true /p:Threshold=80 /p:ThresholdType=line`).
  - **Swift:** `swift test --enable-code-coverage`, then `llvm-cov report` checked against 80.
  - **Node:** `node --test --experimental-test-coverage --test-coverage-lines=80`.
  - **C/C++ host targets:** LLVM `-fprofile-instr-generate -fcoverage-mapping`, then `llvm-cov report` checked against 80. Stale raw profiles are cleared before each measurement.
  
  CI runs the same script, so the same gate blocks the PR. This gives one source of truth, so local and CI cannot drift. It also keeps the entry point testable, and lets the hook stay identical across repos. Do not put per-stack test logic inside the hook itself. Hooks that do (older project-template/Voxa shape) should migrate when they are next touched.
- The hook validates the **staged snapshot**, so unstaged edits cannot mask a broken staged file. It runs on every commit, including docs-only commits. A missing tool, failed test or suite discovering zero tests **fails** the commit visibly rather than skipping. `scripts/test.sh` unsets `GIT_DIR`/`GIT_INDEX_FILE` (`git rev-parse --local-env-vars`) before running fixture repos.
- If the hook fails, fix the cause. Do not bypass it.

---

## 6. Pull requests, CI and required checks

Standard workflows (names must stay stable because rulesets reference them):

| Workflow | Trigger | Purpose |
|---|---|---|
| `pr-checks` | `pull_request` → main (opened, edited, synchronize, reopened) | `Branch Name`, `PR Title (Conventional Commits)` |
| `ci` | push to main and to feature-type branches, plus `pull_request` → main | `Changeset Check`, `Repository Script Tests`, stack tests (Node / .NET / Swift / firmware), aggregate `CI Required` |
| `codex-pr-review` | `pull_request_target` (opened, synchronize, reopened, ready_for_review) | Single `Codex Review` check |
| `security-audit` / `code-scanning` | PR, main and schedule | Gitleaks full-history scan, CodeQL (high-severity SARIF gate), dependency audits, action-pin and permission checks; aggregate `Security Audit Required` |
| `iac-lint`, `infrastructure-validate` | PR / push touching IaC | Bicep lint, build, what-if or validate |
| `ensure-codex-ruleset` | push to main / dispatch | Applies `.github/required-checks.json` as an active strict ruleset (needs `REPO_ADMIN_TOKEN`) |
| `release` | main (after CI) | Changeset-driven semver tag and GitHub Release |

Rules:
- Expensive jobs (backend, iOS, firmware, infra) are **path-filtered**. Cheap repository checks always run. Path selection is shared between local and hosted checks, and an unclassifiable change selects **conservatively**.
- Aggregate gates (`CI Required`, `Security Audit Required`) fail unless every selected child succeeded. A cancelled or never-run child is not success. They also run on docs-only changes.

### Required checks and the visible check budget

- **Exactly five required checks**, with these names, enforced on `main` through `.github/required-checks.json` and the ruleset in every repository: `Branch Name`, `PR Title (Conventional Commits)`, `CI Required`, `Security Audit Required`, `Codex Review`. Do not require individual child jobs; the aggregates cover them. A repository where any of the five is not enforced is out of standard.
- **Visible check budget: at most 8 checks on a typical PR, and never more than 10 on any PR.** The count includes skipped jobs and checks added by third-party apps. Each repository's README lists the checks it expects, so the count can be verified.
- **Fold work into steps, not jobs:**
  - Change detection is a step inside the job that uses it, never a separate job.
  - `Changeset Check`, repository script tests and a component's unit, integration and coverage gate are steps of **one job per component** (e.g. backend, iOS, firmware, infrastructure).
  - Secret scanning (Gitleaks), dependency audits and action-pin and permission checks are steps of **one** `Security Scan` job.
  - CodeQL runs as **one** job covering all languages. GitHub also adds a code-scanning summary check when results are uploaded, which counts towards the budget.
- **One tool per job type.** Use one secret scanner (the repository's own Gitleaks), not an extra app such as GitGuardian alongside it, unless Simon decides otherwise for that repository.
- **No duplicates:** each check name appears once per head commit. If the same check runs twice (from two triggers or two workflow files), fix the triggers.
- **Matrices** fan out only when parallel runs are needed to keep the run time reasonable (roughly over 10 minutes). Otherwise the job loops over the targets itself.
- **Unaffected components** are skipped at step level inside their job where possible, rather than appearing as separate skipped jobs.
- **Failures stay easy to find:** each step has a clear name, and the aggregate's summary names the failing step. Folding jobs together must never hide which check failed.
- Pin third-party actions to a full commit SHA with a version comment. Use minimal `permissions:` and scope each secret to the step that needs it.
- Dependabot: monthly grouped Actions updates, with security updates kept separate.
- A PR description covers linked issue, user-facing behaviour, implementation summary, tests run (with evidence), risks, screenshots for UI changes, and Azure validation evidence for infra changes.
- Every PR description ends with an **Instruction check**, each item with its evidence (commit, command or run link): the red run and then the green run of the tests (§4), the number of pushes, the diff size against the target branch (§7), the local review that ran with its findings, their outcome and its token use, and the `Codex Review` result.
- Before handing over, resolve CI, Codex and reviewer findings.

### Local review before every push

Every push needs a local review first, after the hook has passed. The review command for each agent is in `CLAUDE.md` for Claude and in the Codex-specific notes below for Codex. Judge its result with `pull-request-review`.
- Review the whole branch diff against the target branch, not only the last commit or the uncommitted changes.
- Fix every significant finding test-first (§4), or record in the PR description why it stays open.
- If the code changes after the review, review again before pushing.
- Push once: when the work is complete and reviewed. All fixes for one round of findings go out in one push. One push per finding is not "push once", because every push starts a paid `Codex Review`.
- It is in addition to CI's `Codex Review` (§7), never instead of it.
- It is never run in the hook. It is paid, slow and not deterministic, and the hook must stay offline and deterministic (§4, §5).
- It is not free: it uses the Claude or ChatGPT plan or API credits. Report its token use in the Instruction check, as the tool shows it.

---

## 7. Codex code review

- **Every change on a PR is reviewed.** The review runs when the PR is opened, reopened or marked ready for review, and **again on every new push** (`synchronize`). Each run reviews the complete PR diff against the base at the new head commit, so a review of an earlier commit never counts for a later one. The check must be green on the **latest** head before the PR is ready to merge. Draft PRs are not reviewed until marked ready.
- Exactly **one** Codex review check per repo (`Codex Review`), implemented in `.github/workflows/codex-pr-review.yaml` + `.github/scripts/codex-pr-review*.mjs` with rubrics in `.github/review-rubrics/` (`pull-request-review.md`, `clean-code.md`, `clean-architecture.md`). Do not add a second review app, status or job.
- It runs on `pull_request_target` using **base-commit scripts and rubrics only**. The PR diff is untrusted data, and PR-head code is never executed with secrets. `OPENAI_API_KEY` is a repository secret used only in the provider step. Model defaults to `gpt-5.5` (override with `CODEX_REVIEW_MODEL`).
- The review is tied to the exact head SHA. Critical/High findings block the check. A missing key, API error, malformed output or oversized diff **fails** the check, and there is no passing fallback.
- **Diff size:** before opening or updating a PR, measure the full diff against the real target branch and keep it comfortably below `CODEX_REVIEW_DIFF_MAX` (default 120,000 characters). If it is too large, **split the work into smaller coherent PRs without asking**. Each split keeps its tests and documents its dependencies. Never raise the limit, truncate the input or bypass the check.
- **Lock files:** generated dependency lock files (`package-lock.json`, `npm-shrinkwrap.json`, `yarn.lock`, `pnpm-lock.yaml`, `packages.lock.json`) are not sent to the review, because one can exceed the limit on its own and cannot be split. The review script removes them before the size check, tells the model which files were skipped, and lists each skipped file with the SHA-256 of its diff in the posted review. The limit applies to everything else, and dependency risk is covered by the security audit and Dependabot. Reference implementation: `tinyrobotcompany/Switchboard` (`.github/scripts/codex-pr-review-core.mjs`, `excludeLockFiles`).
- Workflow changes take effect only after they merge to `main`. The bootstrap PR that introduces the review needs normal human review, so do not claim it was reviewed automatically.
- If a live review fails, read that run's logs, find the failing step and prove the fix offline. Do not keep rerunning a paid review.
- Its findings are handled like the local review's (§6): fix every finding of the round test-first, run the local review again, then push once. The two-round stop (§4) applies.

---

## 8. Changesets and releases

- Every releasable PR adds `.changeset/<name>.md`:
  ```md
  ---
  "<repo-name>": patch | minor | major
  ---
  Short human-readable release note.
  ```
  `patch` = fixes/internal, `minor` = features, `major` = intentional breaking change. Docs-only and pure CI-version-pin PRs are exempt, as each repo's `changeset-check.sh` defines. Workflow logic, permission and script changes still need a note.
- **The changeset text is the release note.** Write it for a human reader: what changed, who it affects, and any action needed (migration, new secret, re-pairing a device). Never write "misc fixes".
- After the intended main commit passes required validation, `release` computes the next version from pending changesets (`compute-next-release.sh`), tags **that exact commit** `vX.Y.Z` and publishes a **GitHub Release whose body is the release notes**: every pending changeset note, grouped by major/minor/patch. Where a repo keeps `CHANGELOG.md` or `docs/releases/`, the same notes are added there in the release PR or job. A release without notes is a failed release.
- Releases are idempotent: a retry after tagging but before publication must still produce one tag and one release with complete notes.
- iOS builds take their version from the release tag (§10), so every TestFlight build maps to a GitHub Release and its notes.

---

## 9. Azure infrastructure CI/CD

- All Azure resources are defined in **Bicep** (`infrastructure/bicep/main.bicep`, bootstrap in `infrastructure/bootstrap/`) and reviewed in PRs. Use `azure-architecture`, `azure-networking`, `azure-security-best-practices` and `azure-well-architected-framework` when designing.
- **PRs:** `iac-lint` + `infrastructure-validate` (lint, build, guard tests, what-if) with no deployment.
- **Deploy:** `infrastructure-deploy-dev.yaml` runs on **push to `main` when infrastructure paths change** (`infrastructure/**`, `backend/**`, `functions/**`, or the infra workflow files themselves), serialised with `concurrency` and `cancel-in-progress: false`. Guard tests run first, then a check that the required secrets are present, then OIDC login and deploy.
- **Auth:** GitHub OIDC → **user-assigned managed identity**, with the federated credential scoped to `refs/heads/main` and immutable GitHub owner/repo IDs. Create it with `scripts/setup-azure-auth-for-pipeline.sh <env>`. **No client secrets.** Use the `azure-app-registration-oidc` profile only when Entra/Graph permissions or multi-tenancy require it.
- Required repository secrets: `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`, `AZURE_LOCATION`, `AZURE_RESOURCE_GROUP` (+ `OPENAI_API_KEY` where used). Never hard-code regions, subscription, tenant or client IDs, or resource names. `AZURE_LOCATION` drives the region. **The default region is `francecentral`**, so record any other region (service availability, customer data residency) in an ADR.
- **Baseline:** least-privilege RBAC at the narrowest scope; private networking (VNet, private endpoints, private DNS) with networking in its own resource group; Key Vault for secrets; Application Insights + Log Analytics; managed identity everywhere; cost-minimal footprint (e.g. Functions Flex Consumption, Cosmos DB Serverless off by default). **Any new paid service needs an explicit cost and architecture decision (ADR) first.**
- Promote the **same immutable artifact** from dev to prod. A manual trigger is not an approval mechanism.
- **No GitHub Environments by default.** Use repository secrets, scoped to the step that consumes them, and keep dev/prod separation in distinct OIDC identities and trusted workflow claims. Exceptions (e.g. an external customer's repository that mandates environments) are decided by Simon case by case. Record each one in that repo's guidelines or an ADR, and never introduce one on your own initiative.
- Portal changes are limited to inspection, emergency recovery or an approved one-time bootstrap.

---

## 10. iOS CI/CD

- Swift + SwiftUI under `ios/`, supporting iPhone and iPad from the start. The project is generated from `ios/project.yml` where present. Fastlane lives in `ios/fastlane/` (`Appfile`, `Fastfile`, `Matchfile`) with match-managed signing.
- **PRs and branch pushes:** path-filtered `ios-ci` / `ios-tests` on `macos-latest` (build + unit tests, project validation via `validate-ios-project.sh`).
- **TestFlight (the default, Voxa pattern):** chain `CI` → `Release` → `iOS TestFlight` with `workflow_run` on main. Release runs on `workflow_run` of CI, and TestFlight runs on `workflow_run` of Release when it succeeds. A build ships only when a `v<semver>` tag exists for that commit. `MARKETING_VERSION` comes from the tag and `CURRENT_PROJECT_VERSION` from the run number, so `CFBundleVersion` is monotonic. `workflow_dispatch` is only for re-uploads/hotfixes, and only with permission. **Do not trigger TestFlight on push to main.** It races the release tag (tags pushed with `GITHUB_TOKEN` do not trigger workflows) and uploads builds with nothing releasable.
- The workflow validates every required secret by name first (`*_APP_IDENTIFIER`, `*_TEAM_ID`, `MATCH_*`, `APP_STORE_CONNECT_API_KEY_ID`, `APP_STORE_CONNECT_API_ISSUER_ID`, …). Uploads stay skipped until an Xcode project/workspace exists.
- **The app contains no privileged credentials.** It calls the backend, and AI keys stay server-side. Any direct client→provider path (e.g. OpenAI Realtime WebRTC) uses short-lived, backend-issued secrets only.

---

## 11. Preferred technology stack

Use the repository's **accepted** stack. For new work, default to:

- **Mobile:** Swift / SwiftUI, Fastlane, TestFlight.
- **Backend:** .NET 10 modular monolith with clean-architecture layers (`Domain`, `Application`, `Infrastructure`, `Api`) on Azure Functions (Flex Consumption). Node/TypeScript Azure Functions are acceptable for small proxies (e.g. `functions/<name>-api`).
- **Web frontend:** Next.js with TypeScript. The folder is always named `frontend/`.
  - Create it **only** with the official procedure, https://nextjs.org/docs/app/getting-started/installation: `npx create-next-app@latest frontend --yes` (the recommended defaults: TypeScript, ESLint, Tailwind CSS, App Router, no `src/` directory).
  - Keep the generated structure exactly as generated. Do not invent, rename or restructure folders.
  - Add anything else (static export, Vitest, other tooling) only as the official Next.js guide for it describes, and record any departure from these guides in an ADR approved by Simon first.
- **Cloud:** Azure, Bicep, GitHub Actions + OIDC.
- **Repository automation:** Node.js 22 standard library (`node --test`) and POSIX shell, with pinned and locked dependencies.
- **Firmware/hardware:** ESP-IDF (C/C++) on ESP32 / ESP32-P4, CMake host tests with sanitizers, and device validation recorded separately from host tests.
- **AI:** OpenAI models server-side through a model router / prompt registry. Microsoft Agent Framework for agents, using the **.NET** SDK (`microsoft-agent-framework`).
- **Python is not part of the stack.** Do not write Python for application code, backends, agents, hooks, workflows, validation, test runners or tooling, and do not add Python manifests (`requirements.txt`, `pyproject.toml`). Use .NET, Swift, Node or shell instead.
  - **Only exception:** C/C++ firmware projects may *invoke* the vendor's Python-based toolchain (e.g. `idf.py`, `esptool.py` for build/flash/monitor). Treat it as an external tool and do not write project Python around it.
  - Existing Python in a repo is legacy, not precedent. Do not extend it. When that area is next substantially changed, propose a migration in an issue.
  - Python examples in skills and references are background material only. Apply the .NET/Swift/Node equivalent.
- **Project management:** GitHub Projects v2 with standard `Status` and `Priority` fields (`gh-project-ops`).

---

## 12. Documentation and decisions

- The PRD holds product intent and NFRs. GitHub issues hold scoped work and acceptance criteria. ADRs in `docs/adr/NNNN-*.md` record architecture decisions (`architecture-decision-records`).
- Make architecture-affecting decisions in the PRD, an ADR or the issue **before** implementing them.
- The README documents one-time setup, commands, the trigger/check-name matrix, security scans, the changeset format, releases, deploy/signing triggers, secrets by name and troubleshooting. Keep it in step with reality, and separate active controls from planned ones.

---

## 13. Agent in Chief and sub-agent working protocol

Applies whenever work is split across several agents. (Claude Code sessions follow the Claude-specific version of this protocol in `CLAUDE.md`, which replaces this section for them.)

The Agent in Chief (AiC) owns the overall plan, architecture, task allocation, integration and final quality review. Sub-agents perform clearly bounded assignments with explicit file ownership, dependencies and acceptance criteria.

Simon approves every outgoing assignment or follow-up message before the AiC sends it. Messages may be approved as a batch. Each approved assignment also authorizes a structured return report from that agent. Sub-agents do not communicate with one another or with external parties.

Within an approved assignment, an agent works autonomously. If it needs changes outside its ownership, it reports the dependency to the AiC. The AiC prepares any necessary reassignment or cross-agent instruction for Simon's approval before sending it.

Each coding agent uses a separate branch and dedicated worktree. The AiC reviews the results, coordinates integration and reports what is verified, what remains unverified and which decisions need Simon. An agent declaring its work complete does not establish that the integrated change is ready.

Task approval does not override the engineering rules or authorize merges, deployments, hardware changes or manual workflow runs.

### Instructions common to every agent

> You work under the Agent in Chief and Simon's Engineering Operating Model. You are not alone in the codebase. Preserve others' changes and stay within your assigned ownership.
>
> Read applicable repository instructions and required skills before acting. Perform coding work only in your assigned branch and dedicated worktree, created from the agreed baseline. Report the baseline SHA and worktree path.
>
> Follow Red → Green → Refactor for behavior changes. Run the failing test before implementing the fix. Preserve all hooks, coverage gates, required checks and review limits.
>
> Do not modify files outside your ownership without an approved reassignment. Report required cross-boundary changes instead.
>
> Do not merge, force-push, deploy, flash hardware, program eFuses, manually trigger/rerun workflows, or access/print secret values. Pushes and PR creation follow the approved delivery checkpoint.
>
> Do not contact other agents or external parties. Report to the AiC through the approved return format: changes, tests and evidence, unresolved findings, cross-component requests, risks and readiness.
>
> Stop dependent work when requirements conflict, access is missing, unknown edits could be overwritten, or an unresolved architecture decision is required. Continue independent authorized work where possible.
>
> Distinguish source inspection, executed tests, inferred behavior and live-device or cloud validation. Never report an unperformed check as passed.

---

## 14. Definition of done

- For iterative product work, apply `agile-delivery`: state the smallest useful slice and user-testing checkpoint before implementation, provide a concrete testable handoff, and record feedback before expanding to the next slice. Distinguish engineering completion from feedback pending and user acceptance; green automated checks do not establish user acceptance. Preserve existing engineering and release gates.
- Acceptance criteria are met, and tests were written first and pass locally through the hook, with unit coverage ≥ 80% per tested component.
- The behaviours and rules were stated, and their tests run red, before the code. The red and green runs are recorded in the PR's Instruction check (§4, §6).
- The local review ran on the final diff, with every significant finding resolved or recorded in the PR description (§6).
- CI, security audit and Codex review are green, or any failure is understood, documented and explicitly accepted by Simon.
- Changeset, docs, README, ADR/PRD are updated where required.
- The diff is below the Codex review limit, with one intent per PR.
- The report says what was verified (command or run link), what remains unverified, and any owner decision still pending.
- No merge, deploy, pipeline rerun or force-push happened without permission.

---

## Codex-specific notes

- `~/.codex/skills` is a real directory holding one link per skill of the local `custom-skills` clone (never a link to the clone itself, so worktrees inside the clone are never loaded), kept up to date by `scripts/sync-local.sh`: automatically by the `local.custom-skills.sync` LaunchAgent: at login and every Monday at 09:00 on Simon's machine (installed with `--weekly`), so a merge to `main` arrives within a week, and once a month by default elsewhere. Run it manually for an immediate sync. Invoke a skill explicitly with `$skill-name` (e.g. `$branch-discipline`), or let a matching request trigger it.
- Do not edit the clone's `main` checkout directly. Changes go through a branch/worktree and a PR to `custom-skills`, and create worktrees only under `.worktrees/` inside the clone, as in §3. Never create worktrees outside the project folder.
- **Local review before every push (§6):** in the Codex CLI, run `/review` with the preset "Review against a base branch (PR Style)" and pick the target branch, or run `codex review --base main` non-interactively. Both review the branch against the base and do not change the working tree. Checked on 2026-12-15 in https://learn.chatgpt.com/docs/codex/cli (formerly https://developers.openai.com/codex/cli/features) and in `codex review --help` of codex-cli 0.177.4.
- Repo-level `AGENTS.md` files are layered on top of this one, and the nearest file to the edited path takes precedence.
- Codex owns repo structure, backend contracts, CI/CD, infrastructure, security-sensitive flows and cross-cutting guardrails unless the repo's guidelines allocate work differently.
