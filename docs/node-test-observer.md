# Observing Node tests across Git revisions

Use this offline pilot to record a reproducible baseline and final result for a single named test per file. It is independent of the existing hook. It does not replace full test suites or coverage checks.

**Run only trusted test code in a disposable, unprivileged worktree with no secrets or signing keys.** Tests and imported modules execute as the caller. The child receives a minimal environment and a fresh scratch directory, but it can still access the account's files and network. Never run this command in the protected issuer account. Running untrusted code requires an independent sandbox.

## Try it

From this checkout, run `node --test scripts/tests/node-observer.test.mjs` with Node 22.22.0 or a compatible version. The tests create short-lived fixture repositories under `.artifacts` and exercise both success and refusal. They do not change your index. Do not copy the synthetic identifiers from the [sample plan](examples/node-observer/plan.json) into a real submission.

## Record a change

1. Save a plan with the repository, issue, exact base commit, approved specification digest, author and ordered cases. Version 1 accepts high-risk cases for Claude and Codex. The repository, task, specification digest and authorship are declarations for independent validation.
2. Stage tests and fixtures first. Each case lists a single top-level `node:test` test in a dedicated `.test.mjs` file. Include all local dependencies explicitly. Production paths must already exist and match the baseline in the index. Use repository-relative paths with simple ASCII names. The observer rejects path traversal, symlinks, overlapping roles within a case and unresolved index stages.
3. At the repository root, set `OBSERVER` to the absolute path of the trusted `scripts/node-observer.mjs` installation with its reporter alongside. Set `PLAN` to the plan file. Use fresh private output paths for each observation.

```sh
umask 077
mkdir -p .artifacts
node "$OBSERVER" before "$PLAN" > .artifacts/before.json
```

Continue only on exit 0. Preserve the baseline independently. A `change` case needs one failing assertion whose full message matches `expected` exactly, for example `assert.fail('skip accepted')` when an invalid skip succeeds. Errors from imports or runtime exceptions do not qualify. An `existing` case names the protecting contract in `expected` and must pass on both revisions with the same declared production bytes.

4. Implement the change, run the usual tests and commit through the hook. Check the exact descendant commit against the original plan and observation.

```sh
node "$OBSERVER" after "$PLAN" .artifacts/before.json "$(git rev-parse HEAD)" > .artifacts/results.json
```

The final command checks the committed tests and fixtures against the saved identities before execution. It replays the baseline and compares the observations, then runs the final tests in fresh directories. It ignores unstaged edits and the current index. A change requires different production content and exactly one passing test. A changed test or fixture needs a new baseline. Never relabel a previous observation.

A successful final command emits only `context` and `runs`, compatible with the high-risk assurance issuer on branch `feat/assurance-validator` at commit `ae50b94`. Each digest is lowercase SHA-256 over UTF-8 compact JSON of ordered pairs `[path, SHA256(file bytes)]`. The fixture list starts with the test file. Source order follows the plan. Digests cover bytes and relative paths, excluding Git mode bits. Each Git blob read has a 1 MiB process buffer and each test invocation has a ten-second timeout. Unsupported inputs and failures return exit 1 and a blocked decision. Discard failed output.

## Retain observations under a separate account

The optional `scripts/observation-store.mjs` command reads JSON from standard input. It never starts Git, runs project code, loads a signing key or follows an input path from the job data. The same [plan validation](../scripts/observation-plan.mjs) applies at both ends. Try the workflow with `node --test scripts/tests/node-observer.test.mjs scripts/tests/observation-store.test.mjs`. These tests use private fixture directories under the current account.

### Collector prerequisites

- Install the store and its sibling `observation-plan.mjs` from trusted code. Use a separate unprivileged collector account. Protect the installation, parent directories, process environment and collector control channel from both the author and test executor. Keep signing authority separate.
- Allocate a fresh private directory for one approved attempt. The collector chooses the canonical absolute path in `JOB`. Place an independently approved `plan.json` there and supply its exact lowercase SHA-256 as `PLAN_SHA` from the approval record. A digest calculated from the submission itself cannot attest to approval.
- The collector checks effective ownership and refuses group or other permissions. Use mode 0700 on the directory and 0600 on its inputs. Linked input files, symlinked directories and files larger than 1 MiB are refused. Administrators must independently check parent permissions, ACLs and account separation.
- Obtain the observer's successful stdout through an authenticated channel. The commands below assume a collector-controlled inbox. Never allow the author to select an input path, replace a stored approval or run arbitrary commands as the collector.

### Retention sequence

Run the first command before accepting implementation work.

```sh
node scripts/observation-store.mjs before "$JOB" "$PLAN_SHA" < "$INBOX/before.json"
```

Only exit 0 with `status` equal to `retained` succeeds. The store saves the original bytes as `before.json`. The acknowledgement includes the file digest and a `binding` computed as SHA-256 over compact UTF-8 JSON of the array `["node-baseline-v1", PLAN_SHA, digest]`. Retain both the approved plan hash and binding independently of the test executor. Return only a copy of the saved baseline for replay.

For the final run, supply the original binding as `BASELINE_BINDING` and the independently expected commit as `HEAD_SHA`. The collector rechecks the baseline, the scope, every before result and all test, fixture and source identities. It requires a passing result per case and the expected source change or preservation.

```sh
node scripts/observation-store.mjs after "$JOB" "$PLAN_SHA" "$BASELINE_BINDING" "$HEAD_SHA" < "$INBOX/results.json"
```

The retained `results.json` keeps the issuer input format. Each publication uses a private temporary file and an exclusive hard link. A second writer cannot overwrite a result through this interface. On any failure, including an interrupted publication, stop and inspect the private job. Never delete or overwrite a record to obtain a pass. A fresh approved attempt uses a new directory.

## Evidence boundary

The two runs demonstrate observed behaviour against supplied snapshots. A local author could recreate a baseline later or modify the plan and evidence. This command cannot prove edit chronology, test completeness, origin identity or isolation. The store checks the sequence of submissions. An operator with write access could still replace records directly, and a forged first submission could arrive after implementation. The store cannot authenticate stdin or prove when code was written. A separate account, independent approval record and trusted observation channel are prerequisites for enforcement. Keep the existing review and approval process.
