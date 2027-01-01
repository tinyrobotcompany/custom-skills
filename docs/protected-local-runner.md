# Protected local runner pilot

**Design only.** [ADR 0004](adr/0004-protected-local-runner.md) proposes a Mac installation. No service, live key, Switchboard integration or required gate is installed by these documents. A synced instruction file tells an agent what to do. Only an independently enforced gate can block a PR when the agent skips a step.

## Starting point

| Snapshot | Available evidence | Missing control |
| --- | --- | --- |
| [Assurance validator](https://github.com/tinyrobotcompany/custom-skills/blob/ae50b94b557cd0d4351fef9b1d2fba7df7e980ea/docs/review-assurance.md) | Offline policy, review capture, receipt and instruction checks | The caller can supply responses and a job-local signing key. |
| [Node observer](https://github.com/tinyrobotcompany/custom-skills/blob/bbc0bddea6323c57f2d3c8d5ecc570745496d5d4/docs/node-test-observer.md) | Baseline replay, committed results and a plan-bound observation store | The child shares the caller’s identity. Storage permissions alone cannot authenticate input. |
| [Switchboard launch path](https://github.com/tinyrobotcompany/Switchboard/blob/ca3dec5fcabcb0ced68342a6236e441a24483fef/backend/Switchboard.Api/Factory/FactoryEndpoints.Runs.cs) | Single and [batch](https://github.com/tinyrobotcompany/Switchboard/blob/ca3dec5fcabcb0ced68342a6236e441a24483fef/backend/Switchboard.Api/Factory/BatchStarter.cs) starts share StartTerminalAsync | Neither path establishes a trusted assurance result at this snapshot. |

## Who can do what

| Principal | Allowed | Must be denied |
| --- | --- | --- |
| Author and Switchboard | Request a job, submit candidate snapshots, read safe status | Approve assignments, supply results, set risk, write pins or read keys |
| Simon through a separate operator identity | Confirm policy, approve an exact assignment or revoke it | Implicit approval from issue text, chat output or a batch start |
| Collector | Allocate job IDs, freeze inputs, launch isolated workers, retain observations | Read signing key, change approved policy or sign |
| Test guest | Read the frozen fixture and write temporary test output | Host files, credentials, network and persistent state across runs |
| Reviewer worker | Use a dedicated provider session and return an answer | Shell, project tools, user configuration, unrelated credentials and signing socket |
| Issuer | Read protected policy and validated collector records, sign and deliver | Run submitted commands, accept private keys from a job or edit verifier pins |
| Verifier | Read expected policy, pinned public key and private receipt | Issue evidence, accept author-selected trust roots or disclose raw reviews |

Use separate local Unix stream sockets for submission and issuance. Check the kernel-reported peer on each connection using [getpeereid](https://developer.apple.com/library/archive/documentation/System/Conceptual/ManPages_iPhoneOS/man3/getpeereid.3.html) and an explicit account allowlist. It identifies an account, so a click in a process sharing the author’s account cannot prove Simon approved anything. Pilot with a separate operator login and protected approval utility. Deny unattended elevation and access from the author to that session. If the Mac cannot demonstrate this separation, stop the pilot.

Accept only bounded, versioned messages with a fixed schema and server-generated job ID. Cap each control message at 1 MiB. Transfer snapshots separately as data, verify digests and reject unsafe paths and links. Never take executable paths, shell commands, policy locations or key locations from a request. Serialize state transitions per job. Record the actor, time, attempt, input digest and outcome before acknowledging a transition. A crash or duplicate delivery must never spend a second reviewer call or turn an incomplete job into a pass.

## One high-risk change

1. **Check the factory launch.** At the shared start method, run the protected preflight against the actual launch home and approved catalog revision before persisting a run or starting a terminal. Repeat when each queued item gets a slot. Preserve the fixed first message. On failure or timeout leave the issue available and report the reason. Record the revision on success and confirm the fresh session loads it. Direct CLI work still needs the same evidence at verification.
2. **Freeze the scope.** The operator approves repository identity, issue, target branch and base SHA, specification digest, author family, risk, policy revision and ordered cases. Compare the final changed paths with the approved scope. Unknown classification blocks for review. The collector binds a fresh job ID to this context. Keep any fields beyond the prototype schema in protected state until a versioned signed format covers them.
3. **Challenge the plan.** Have a fresh reviewer derive cases from the requirements before seeing implementation. Claude reviews Codex work and Codex reviews Claude work. Include relevant specialist assignments. Show Simon the exact prompt, destination, attempt and data to be shared. Bind approval to the job, prompt digest and reviewer. Consume it once. Every retry or follow-up needs approval. Capture provider output directly and stop on malformed output, missing approval or unresolved findings. Reapprove a changed plan.
4. **Observe red.** Freeze the staged tests against independently fetched base production bytes. The trusted supervisor starts a clean guest and captures the run. Require the planned assertion failure for each change and a pass for each existing safeguard. Reject import errors and empty suites. Persist the plan digest and first observation binding before releasing the implementation step. This establishes observation order only. It cannot prove when someone first wrote code elsewhere.
5. **Observe green.** After the ordinary staged hook and commit, replay the frozen tests against the baseline and exact descendant head in clean guests. Require unchanged tests, expected baseline results and passing final cases. Reconcile all declared cases. Run the required whole-branch local review and separately capture the approved independent implementation assessment. A finding returns to regression tests. Two successive significant rounds require an audit. Changed head invalidates final results and reviews. Changed base, specification, tests or policy restarts the baseline.
6. **Issue before pushing.** Recheck revocation, current policy and all required outcomes. Sign only the final committed head. Deliver the private bundle and confirm independent retrieval before the one reviewed push. Requiring a final SHA in the pre-commit hook would create a circular dependency. A local refusal alone cannot stop a manual push.
7. **Verify before accepting.** Independently derive scope and the exact repository, target, base and head from trusted GitHub data. Verify the signature and repeat all policy checks. A moved base, revoked key, missing record or unavailable verifier blocks acceptance. Repeat reads for the same valid context are safe. Never reuse approval to launch another review. Hosted Codex Review remains mandatory.

## Credentials and private handoff

Generate a dedicated Ed25519 key under the issuer identity after approval. Keep it outside every job directory in a fixed private directory (0700) and a single-owner file (0600). Reject wrong ownership, links and path substitution. Verify the public fingerprint independently with Simon before pinning it on the verifier. Keep provider credentials in separate reviewer-only storage. Never inherit the developer’s shell environment or copy login credentials into guests. Prove provider access with the chosen restricted account before permitting real prompts.

For the pilot, transfer synthetic bundles manually between isolated identities and verify against independent pins. For automation, evaluate a private evidence store with issuer-only publication, immutable entries and verifier-only reads. Index by immutable repository ID, base, head and policy digest. Require a trusted mapping to the signed repository name. Keep the approved job, revision, expiry and key identity bound to the receipt through a versioned signed envelope. The prototype alone lacks these guarantees. No store or paid service has been selected.

Keep private reads and secrets out of PR-controlled workflows. Demonstrate that the required validation job and its result cannot be replaced by a PR edit. Use base-owned verification before untrusted execution and isolate credentials from later steps. If that cannot be guaranteed, leave enforcement disabled during design and return the integration decision to Simon. Preserve five required checks. Follow [GitHub’s secure workflow guidance](https://docs.github.com/en/actions/reference/security/secure-use) and [event restrictions](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request_target).

Expose only status, reason code, revision and opaque job ID in Switchboard. Keep prompts, answers, logs and receipts private. Destroy guests after each run. Agree retention and deletion periods before real data enters the pilot. On suspected compromise stop issuance, revoke the verifier pin immediately, invalidate affected jobs, replace the key and repeat evidence collection. During an outage keep enforced work blocked. Restore only a previously approved runtime with current pins.

## Rollout and acceptance tests

Each row is a separate delivery checkpoint. Start with failing tests and synthetic inputs. Advance only after recording the command, expected refusal and observed result for each case.

| Stage and owner | Required demonstration |
| --- | --- |
| 1. Custom-skills issuer | Issue and verify with an isolated ephemeral key. Reject job-supplied keys, links, wrong modes, replacement attempts, altered policies and revoked pins. |
| 2. Mac operator and collector | Prove denial from the author account, including forged approvals and direct issuance. Reject duplicate and concurrent attempts. Demonstrate guest isolation, interruption recovery and fresh state between runs. |
| 3. Switchboard | Exercise single and batch starts, a pin change while queued, unreadable home and malformed preflight. Denied launches create no active run or terminal. A retry needs fresh approval. |
| 4. Independent verifier | Shadow a synthetic PR. Test missing receipts, changed head or base, repository mismatch, PR edits to validation, unavailable storage and key rotation. Verify private material stays out of logs. |
| 5. Simon’s activation decision | Review the trust tests, costs, privacy and rollback evidence. Compare issues caught before push with new significant findings at hosted review, plus elapsed time and reviewer usage. Approve enforcement separately. |

Shadow mode records would-be refusals. It provides no merge protection. The first useful handoff is an offline demonstration that a job cannot substitute its own signing key.
