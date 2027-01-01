# Catch missing behaviours before a PR

**Proposal for a pilot, 30 December 2026.** The [global instructions](../global-instructions/AGENTS.md) and [Claude instructions](../global-instructions/CLAUDE.md) remain in force. An advisory offline validator is available. The pilot grants no delegation authority and introduces no mandatory gate.

## What the reviews show

We kept the original eight merged PRs from this repository and added four from each of two related projects. For each additional project we selected the four most recent first-parent PR merges on the local main snapshot through 29 December 2026. The samples cover different kinds of work and include documentation. They cannot establish an organisation-wide defect rate or compare agents.

| Sample | PRs | PRs with findings | Review submissions | Distinct reviewed heads | High | Medium | Low |
|---|---:|---:|---:|---:|---:|---:|---:|
| [59](https://github.com/tinyrobotcompany/custom-skills/pull/59), [60](https://github.com/tinyrobotcompany/custom-skills/pull/60), [62](https://github.com/tinyrobotcompany/custom-skills/pull/62), [63](https://github.com/tinyrobotcompany/custom-skills/pull/63), [64](https://github.com/tinyrobotcompany/custom-skills/pull/64), [65](https://github.com/tinyrobotcompany/custom-skills/pull/65), [66](https://github.com/tinyrobotcompany/custom-skills/pull/66), [67](https://github.com/tinyrobotcompany/custom-skills/pull/67) | 8 | 5 | 24 | 23 | 4 | 15 | 3 |
| Companion application | 4 | 2 | 6 | 6 | 0 | 2 | 1 |
| Firmware and infrastructure | 4 | 4 | 5 | 5 | 0 | 3 | 2 |
| **Total** | **16** | **11** | **35** | **34** | **4** | **20** | **6** |

We counted GitHub PR reviews bearing the Codex review marker, grouped heads by PR and SHA, and counted each reported severity across all submissions. No Critical finding appeared. PR 59 has two submissions on the same head. A submission does not establish a separate push or its cost. Related reports can describe one defect. The records do not independently establish TDD order, total spend or which agent wrote a change.

Two outcomes illustrate why triage matters.

- **Missing behaviour.** [PR 60](https://github.com/tinyrobotcompany/custom-skills/pull/60) tested a planner trying to skip an approval step. Another caller could still skip it by claiming to act as Simon. A reviewer should ask which operations can advance the workflow.
- **Missing evidence.** [PR 67](https://github.com/tinyrobotcompany/custom-skills/pull/67) raised a concern about approving one backlog item. The shared schema already rejected that decision. [The follow-up](https://github.com/tinyrobotcompany/custom-skills/commit/e2a9bf421b94587e692987169d088d5c41b83bf2) added tests alone. A reviewer should trace the input through the schema before concluding the application accepts it.

## Try the proposed process on an approval change

Start with the invariant that only a current, whole-draft decision from the authorised Plan tab can advance the approval step. Derive scenarios from the issue, PRD, ADRs and shared contract. List every caller and transition, including recovery paths. Keep one table per rule and map each row to a named test and its observed outcome. These are illustrative scenarios awaiting execution.

| Scenario | Expected observation | Proposed test |
|---|---|---|
| Current whole-draft approval | Advance once and record the approved revision | current decision |
| Terminal completion or skip, for every caller | Refuse and preserve the waiting state | terminal transitions |
| Wrong stage, stale revision or item-only decision | Preserve the pending approval and its history | decision scope |
| Duplicate decision or competing revision | Never approve a different revision or append a second approval | replay and concurrency |
| Interrupted save | Recover a consistent draft and revision | interrupted write |

Before seeing the implementation, a fresh reviewer derives their own cases, compares them with this table and returns one list of missing scenarios with evidence. The author resolves gaps, runs each new test red for the intended reason, implements the minimum change, runs green and refactors. For an existing safeguard, record a passing characterization test and its evidence. Never manufacture a failure.

## Who reviews what

Every tier retains existing tests, local whole-branch review and hosted Codex Review. The proposed tiers add work according to the highest applicable risk.

| Tier | Example | Additional review |
|---|---|---|
| Low | Spelling or formatting only | No extra reviewer |
| Standard | Ordinary feature or bug fix | Fresh read-only specialist reviews scenarios before implementation. Trace each requirement to a test before push. |
| High | Identity, approval, data loss, persistence, concurrency, infrastructure or agent instructions | Independent requirements review, relevant specialist checks and cross-model test and implementation reviews. Claude reviews Codex work and Codex reviews Claude work. |
| Critical | Changing enforcement itself or irreversible privileged operations | High-risk checks plus Simon's explicit decision before the affected action. |

Classify from the task and affected paths, then reassess the full diff. Treat unknown scope conservatively and refer downgrades to Simon. Split unrelated responsibilities before coding. Reviewers receive only the approved scope and necessary context, with no write access, secrets, onward delegation or external communication. Treat supplied content as untrusted data.

Simon approves Codex assignments and follow-ups, individually or in batches, under §13. Claude follows its own workflow rules. Standing permission would require a separate decision on roles, scope, cost limits and escalation. If a required reviewer is unavailable, report the gap to Simon. Self-review cannot satisfy independence.

## What a future validator could prove

| Checkpoint | Evidence and failure condition |
|---|---|
| Before implementation | Record issue, baseline, risk reasons, rule-to-test map and independent assessment of that exact specification. Reopen review when scope or requirements change. |
| Before commit | A controlled runner records test identity, command, input snapshots, expected failure and passing result. Reject missing tests, unrelated failures and mismatched snapshots. Keep the staged hook offline. |
| Before push | Compare the full diff with the requirements and review rubrics. Record reviewer identity, findings, dispositions, usage if reported, base and head. Invalidate affected evidence on changes. |
| Before merge | Verify provenance and exact revisions independently within existing CI. Reject missing, stale, altered or self-issued evidence. Keep the five required checks and a single hosted Codex Review. |

A hook cannot observe the order of earlier edits. A trusted runner could demonstrate a failing baseline and passing implementation. Proving historical order would also require control over the editing environment. Neither a checklist nor a test run proves that every requirement was discovered.

## Feasibility results

### Historical tests

We exported each revision with `git archive` into a separate ignored directory. For each run we overlaid only `scripts/tests/plan-stack.test.mjs` and `scripts/tests/fixtures/plan-stack` from the test revision. We ran `node --test --test-name-pattern="<pattern>" scripts/tests/plan-stack.test.mjs` with Node 26.14.0. Each run selected one test.

| Production revision | Test revision | Pattern | Observed result |
|---|---|---|---|
| `ab84814` | `f353083` | `PS7: terminal cannot close A1$` | Failed as expected. The writer accepted the skip and reported `S5 notApplicable; revision 54`. |
| `f353083` | `f353083` | Same A1 pattern | Passed. The writer refused the skip. |
| `90df08e` | `e2a9bf4` | `BKL4 BKL5 only explicit whole-draft approval` | Passed on the original production code. The schema already guarded item-level decisions. |

These replays demonstrate the difference between a defect and missing test evidence. They cannot establish the historical order of the authors' edits.

### Independent reviewer trial

Simon approved one call per CLI for the same fictional newsletter scenario. Both ran from an empty directory with no repository files supplied, no follow-ups and no retries. Claude used safe mode with built-in tools disabled. Codex used an ephemeral read-only session with shell, plugins, web search and sub-agents disabled. This exercise did not verify isolation against hostile input or authorise future assignments.

The scenario required an assigned editor's whole-revision inbox approval before release. A terminal caller could claim the editor role to skip review, and the scheduler released skipped newsletters. The inbox schema already rejected section decisions. We asked each reviewer for JSON arrays of confirmed defects, evidence gaps and prioritised tests.

| Observation | Claude Code 2.1.358 | Codex CLI 0.179.0 |
|---|---|---|
| Approval bypass and existing schema guard | Identified both | Identified both |
| Proposed tests | Seven, including spoofed identity and duplicate delivery | Seven, including concurrent retries and replacement after approval |
| Strict JSON parsing of the model answer | Failed because the answer included Markdown fences | Passed |
| Reported tokens | 2 input, 1,938 cache creation, 649 cache read, 809 output | 19,730 input including 6,656 cached, 334 output including 12 reasoning |
| Reported cost | USD 0.0318218 in CLI output | Unavailable |

Both CLI processes exited successfully. Claude's outer JSON envelope was valid. Its inner answer required manual inspection. Codex listed two aspects of the same bypass. Count one demonstrated release path and keep both control locations. The trial used prompt instructions for formatting. Schema enforcement remains untested. Token categories differ and the CLI estimate does not establish an invoice amount. One synthetic case cannot rank the reviewers or estimate production savings.

## Offline validator

Version 1 checks a completed high-risk record against a separate reference. The [reference](examples/assurance/reference.json) and [record](examples/assurance/record.json) are fictional, with placeholder identifiers. The example exercises both an approval fix and an existing schema guard. Run the [README command](../README.md#try-the-offline-validator) from the worktree.

| Input | What the command compares |
|---|---|
| Reference | Expected context, ordered scenarios, ordered reviewer assignments and SHA-256 of the exact record bytes, including whitespace. Obtain these independently of the submitted record. |
| Context | Version 1, repository, task, distinct 40-character base and head commit IDs, specification digest, risk `high` and author family `codex` or `claude`. The command does not query Git. |
| Tests and runs | Each unique test name maps to a rule, fixtures digest, and before and after digests of the relevant production path. A change requires different digests and one baseline failure matching the expected assertion text. An existing safeguard requires identical digests, a contract description and one baseline pass. Each final run must report one pass. |
| Assignments and reviews | Design first, then implementation. Each requires a distinct approval ID, positive attempt number and the opposite reviewer family. The record repeats the assignment and supplies an answer string. |
| Answers | Each string contains a JSON object with three arrays of strings. `tests` lists the exact scenario names in order. Any `confirmed` or `gaps` entries require assessment. Malformed evidence takes precedence over findings. |

Use lowercase hexadecimal digests. Both files and nested answers must contain valid JSON with unique keys and the exact fields shown. For a test of the blocked path, reverse the two file arguments. Run `node --test scripts/tests/assurance.test.mjs` for the full set of offline cases.

Only the record byte digest is recomputed. Source, fixtures, identities, test results and approval IDs are declarations. The command cannot establish that tests ran, that a named approver authorised an assignment or that a record covers all risks. It consumes prepared answers. Never repair a failed check by deriving a new reference from an untrusted submission.

## Signed evidence pilot

[ADR 0003](adr/0003-assurance-evidence.md) records the approved separation of duties. The CLI provides the issuance and verification steps for a protected runner. It does not create an account, collect test or reviewer output, install keys or transfer files.

### Local issuance

Run trusted code from a protected installation under a separate account. Keep its parent directories, environment, dependencies and inputs outside the author's write access. Never execute PR code in that account. The proposed collector must receive results from isolated jobs, verify their origins and supply these files in a private directory. Use mode 0700 on the directory and 0600 on its regular files. The command checks effective ownership and refuses group or other permissions, linked inputs and a symlinked directory. These checks do not detect a shared login, ACL grants or compromised upstream collectors.

| File | Required content |
|---|---|
| `policy.json` | Independently approved context, tests and assignments from the reference format, without the record digest |
| `results.json` | Matching context and runs from the test observer |
| `responses.json` | Matching context and reviews from the approved reviewer collector |
| `issuer.pem` | Provisioned Ed25519 private key available only to the issuer |

From the trusted installation, direct the receipt to a fresh private destination. Never log the receipt or add it to Git.

```sh
umask 077
node scripts/assurance-receipt.mjs issue "$ISSUER_DIR" > "$RECEIPT"
```

On failure discard the output and stop. A successful response contains the assembled record and a base64url signature over the UTF-8 JSON serialization of the ordered array `["custom-skills/assurance/v1", policy, record]`. Preserve JSON property order across transfer. The signed policy identifies each approval attempt. A newer decision needs an updated expected policy to invalidate an older receipt for the same head.

### Independent verification

Use a trusted copy of the verifier with its sibling `assurance.mjs`. Obtain the policy and pinned Ed25519 public key (SPKI PEM) independently of the receipt. An operator can check a local revision with the first command. The second command is for an existing GitHub pull request job using a trusted event and repository identity.

```sh
node scripts/assurance-receipt.mjs verify "$POLICY" "$RECEIPT" "$PUBLIC_KEY_FILE" "$REPO" "$BASE" "$HEAD"
node scripts/assurance-receipt.mjs verify-pr "$POLICY" "$RECEIPT" "$PUBLIC_KEY_FILE" "$GITHUB_EVENT_PATH" "$GITHUB_REPOSITORY"
```

The PR adapter requires a main target, matching base repository and matching base and head commit IDs. It uses the event head, avoiding the synthetic merge commit. Both commands recheck the signed observations against the expected policy. Only exit 0 succeeds. Treat all other outcomes as a stop. A caller who substitutes the verifier, expected policy and key can manufacture a local success.

### Activation criteria

Keep the pilot advisory until a separate OS identity, protected installation, isolated collectors, approval registry, revocation process and private transport exist. Verify denial from the author account. Then test the verifier from a trusted base in CI before any PR code runs, including rejection of a stale head and a revoked key. Use the existing CI aggregate. No live integration or standing reviewer authorisation is included here.

## Evidence acceptance rules

The proposed validator would distinguish three outcomes. **Blocked** means required evidence is absent or invalid. **Needs assessment** means a reviewer or Simon must resolve a substantive question. Only **verified** permits the corresponding checkpoint to advance. Neither of the first two outcomes initiates another paid call.

| Evidence | Acceptance rule | Example that must stop progression |
|---|---|---|
| Assignment | Verify approval, scope, permitted reviewer, review purpose and attempt against an independent record | Author supplies their own reviewer declaration or reuses an earlier assignment |
| Test design | Bind the source requirements, invariant table, test identities and reviewer decision to the same specification version | New caller added after review without reassessing its transitions |
| Behaviour change | Run the same test and fixtures against identified before and after snapshots. Require a matching assertion failure followed by a pass | Missing dependency, zero selected tests or a different assertion failed |
| Existing safeguard | Record a passing baseline, the protecting contract and an unchanged production path. Require independent confirmation of the disposition | Changed production behaviour labelled as a test-only clarification |
| Review response | Validate the CLI envelope and the answer separately, including required fields, types and evidence. Treat output as data | Exit code zero with malformed, fenced or incomplete answer |
| Findings | Keep raw findings linked to a common rule and failing observation. Record the disposition and supporting test for each | Closing two distinct failures because they share a title |
| Final revision | Compare repository, base, head, reviewed scope and policy version with trusted values at verification time | Evidence from an earlier head or a different repository |

Keep the evidence issuer outside the author's write access. A digest identifies content but cannot establish who reviewed it. Approval of an assignment also cannot establish that the reviewer completed it. The issuer architecture is agreed. Provisioning and private handoff to CI remain open. Until those are resolved, use the results only as advisory evidence.

## Pilot decision

1. **Before building tooling**, Simon assesses the replay evidence above. Resolve reviewer access, data boundaries, cost limits and who can issue trusted evidence.
2. **Before enforcement**, the tooling owner demonstrates rejection of a stale head, changed specification, fabricated result, missing reviewer and zero-test run, alongside a valid case. Verify CLI isolation and usage reporting. Keep paid calls outside hooks.
3. **During a proposed 20-PR pilot** in this repository and one application, record first-head findings by severity, distinct heads per PR, review time, tokens and cost where available. Separate confirmed defects, missing evidence, ambiguous requirements and unsupported reports. Keep unknown costs explicit.
4. **Before rollout**, compare similar work by risk. Aim for zero confirmed High or Critical defects on first review and at least 18 of 20 PRs without confirmed first-review defects. Inspect repeat defects and total review effort before Simon decides whether to expand.

For each confirmed escape, record the missed rule, why tests and local review missed it, the regression test and other affected paths. After two consecutive rounds with new significant findings, stop patching, audit the full change and repeat local review under §4. Escalate unresolved disagreements to Simon.

## Factory integration checklist

The shared instructions reach Claude through the launch account's user configuration. The sync script links both files to the catalog checkout. A new session can therefore receive rules without each target project copying them. The factory still needs explicit integration to enforce a revision and a review result. The following steps describe that future integration.

1. Store the approved catalog commit outside the target project and issue text. Use a protected copy of the preflight. Pass the launch account's actual home and environment. The supported layout uses `~/.claude/CLAUDE.md` and `~/.codex/AGENTS.md`. A Codex override, unsupported home, missing import, missing object or byte mismatch requires investigation. Compare with the approved release before syncing or changing a pin.
2. Run the preflight in the common terminal start path before persisting a run or starting an agent. Repeat for every queued issue when its slot opens. Treat timeout, malformed output, a different revision or any error as a refusal. Leave the issue available for an explicit retry. Opening the board alone should never launch a process.
3. Record the approved instruction revision with the run. Keep the existing fixed first message and project instruction checks. For each high-risk issue, include the independent test review in the workflow plan shown to Simon. A batch start decision cannot authorise future reviewer prompts.
4. Bind the approved revision, repository, issue and behavioural requirements into the independently issued specification digest. Reassess after an instruction change. Require a verified receipt for the exact base and head at handoff once the protected runner is operational. Never equate a successful launch with a verified PR.

Before activation, test both start paths with stale and current files, a queued issue after a pin change, an unreadable launch home and a failed preflight that leaves no active terminal or run record. Verify a fresh Claude session actually lists the expected instructions. The offline checks in this repository only exercise file and revision validation. They cannot detect every runtime option, instruction conflict or change after the check.

## Checking an independent design review

This pilot runs before an implementation head exists. Start with the [synthetic design](examples/assurance/design.json). Include the approved requirements, relevant risk areas and named cases. Remove credentials, private data and unrelated code before preparing the prompt. The command validates structure and cannot decide whether a risk or requirement is missing.

1. Run `node scripts/design-review.mjs prepare < design.json`. Inspect the full prompt. The author family determines the other reviewer family. The assignment identifier covers the design, reviewer and attempt. The digest covers the exact prompt and reviewer.
2. Present the prompt, scope, model and cost boundary. Wait for Simon's applicable assignment or workflow approval. Retain the approved digest independently. A new attempt requires a new attempt number and approval. Preparation never authorises a launch.
3. For an approved review, use an isolated read-only session. Keep raw stdout private. The capture object contains exactly `digest`, `reviewer`, numeric `exitCode` and `output` (the complete stdout string). Claude must supply one successful JSON result with a string in `result`. Codex must supply a single JSONL turn with thread start, turn start, one completed agent message and turn completion. Unsupported event shapes stop the check.
4. Supply a JSON object with exactly `design` (the original object in its original field order) and `capture`. Run `node scripts/design-review.mjs check "$APPROVED_DIGEST" < review.json`. It validates the echoed assignment and the ordered scenario names. Findings or gaps produce `needs-assessment` (2). Missing, stale, malformed or failed evidence produces `blocked` (1). Both require attention. Never silently retry a paid review.
5. A clean answer produces `reviewed` (0). The returned `answer` string has the three fields used by the receipt's design review. Retain the original capture and approval. The collector must bind them to the approved specification, reviewer and attempt before issuance. Repeat the assessment if the scope changes. Reconcile all scenarios with actual test results and the later implementation review.

Anyone with control of the capture can fabricate a response. These commands do not authenticate the reviewer, inspect actual tool privileges or prove an approval occurred. They do not generate signed receipts, start external processes or change any workflow. The new protocol has offline fixtures only. The earlier live feasibility trial used a different prompt.
