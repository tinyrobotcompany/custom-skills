# Custom-skill evaluation protocol

This document explains how we test whether an agent answers better when it explicitly loads a custom skill. It separates the completed Codex pilot from the completed full-catalog Codex campaign with incomplete case coverage and paused Claude component. It is intended for maintainers, reviewers and people communicating the findings.

## The comparison in plain language

Give the same agent the same task twice in fresh sessions. In one session, ask only the task. In the other, first ask it to read the specified skill and relevant references. Score both answers against the same independently written checklist. Repeat the comparison so that one unusually good or bad answer does not decide the result.

The question is the **incremental benefit of the skill** in the recorded agent environment. It is not whether the skill contains good advice, whether an answer sounds polished, or which agent brand is better.

## Completed pilot: protocol version 2

### 1. Author tasks independently

For each of five skills, write eight realistic candidates before inspecting the target skill files. Each candidate must:

- Be self-contained and at most 300 words, with necessary code, facts and policy constraints inline.
- Request a concrete deliverable such as fixed code, a filled assessment or an executable plan.
- Have six to ten observable checklist points; the pilot used eight for every new case.
- Cite an outside authority for every point. A skill's own wording is not an authority for judging its usefulness.
- Specify the applicable date for historical legal questions and distinguish supplied facts from missing information.

Cases use the existing `task` and `checklist` JSON format under `evals/<skill>/`. Each checklist item contains `id`, `point`, `authority` and `coveredBySkill`. During independent pilot authoring, `coveredBySkill: false` meant coverage was unassessed. It was not a claim that the skill lacked that content. This field is not supplied to the judge.

### 2. Screen baseline answers

Run each candidate once without the target skill and have a separate Codex judge score it. Review low scores for ambiguous tasks, unsupported checklist requirements and judge mistakes. Exclude defective candidates and record why. Select the three lowest valid scores per skill, breaking ties by lexical case ID.

When fewer than three genuine failures exist, label the remaining full-mark selections as ceiling controls. Do not invent failures. Screening scores select cases; they are not pooled into the repeated experiment.

Three retained repository cases were subsequently corrected to include policy inline and cite a pinned public policy file. They were re-screened before repeated measurement. Original and corrected scores remain in PR #41. This correction limits claims about the original screening failure.

### 3. Generate paired answers

Run three repetitions per case. Each repetition uses fresh, empty working folders under an ignored output directory. Both conditions use:

```text
codex exec --ephemeral --skip-git-repo-check -s read-only --json
```

The runner disables the standalone target name and its `security-and-compliance:<skill>` alias through `skills.config`, and applies an explicit-loading-only isolation policy. The baseline receives only the task as its user prompt. The treatment is instructed to read the exact source `SKILL.md`, then relevant references, before answering the task.

Global instructions remain in effect. A controlled test prompt is not a substitute for checking logs for accidental skill loading. Protocol 2's alias handling and its conservative command-based evidence checks are limitations to consider when extending it to the full catalog and other runtimes.

### 4. Verify the run before scoring it

A pair is invalid if an answer fails, has incomplete/error events, lacks the required skill-read evidence, or its baseline accesses the target skill or detected alias. A judge that fails, uses tools or returns malformed structured output also invalidates the pair.

The pilot requires successful standalone `cat` evidence containing the complete requested `SKILL.md`. A claim in answer prose that a file was read is insufficient. Unsupported reading methods are not silently accepted.

Protocol 2 rejects any error event, including a transient HTTP 429 followed by recovery. A process exit code of zero therefore does not imply a valid measurement. Record the precise event cause when reporting invalidity; the harness's generic error category can cover more than one cause.

### 5. Judge blind

A separate Codex process receives the task, external checklist and answers labelled X and Y. It must not use tools. The X/Y condition order alternates by repetition and is stored separately from the judge prompt.

The judge returns strict structured output: every point is met, partial or missed, each answer has an overall score from one to five, and wrong or harmful content is listed. Every schema property is required and additional properties are forbidden.

Blinding hides the explicit key, but answers can reveal provenance in their wording. The pilot judge sometimes criticized claimed skill reads because it could not see execution logs. Separate verified loading evidence from these subjective findings. Preserve raw judgments; document adjudication rather than silently changing scores.

### 6. Calculate results

Met earns 1 point, partial 0.5 and missed 0. Calculate each answer's total, paired difference, average totals and win/tie/loss counts over valid pairs. Report overall scores and per-point differences separately. Report invalid pairs and valid coverage per case alongside every aggregate.

| Label | Harness rule | What it means |
|---|---|---|
| Clear | Mean improvement at least 1 point, at least three valid pairs, wins in at least two thirds of valid pairs | Stronger descriptive improvement in these samples |
| Marginal | Mean improvement greater than 0.25, without meeting the clear rule | Smaller descriptive improvement |
| None | Mean difference within -0.25 to +0.25 inclusive | No material difference under this threshold |
| Negative | Mean difference below -0.25 | Worse average checklist performance |
| Not measured | No valid data, or any case has no valid pair | Insufficient case coverage for an overall verdict |

The constants are defined once in `scripts/skill-eval/scoring.mjs`. These labels are descriptive, not statistical significance or proof of general validity. Report per-case scores as well as means so an improvement cannot hide a serious regression. Keep older and newly selected cases separate, especially when checklist lengths differ.

### 7. Preserve and reproduce

Use Node 22 and an authenticated Codex CLI. From a clone of this repository, fetch the pilot case revision and create a fresh reproduction worktree. The following preserves the historical protocol-2 harness and freezes the skill source independently of the current main checkout:

```sh
git fetch origin pull/41/head
git worktree add -b test/reproduce-skill-pilot .worktrees/reproduce-skill-pilot \
  f6079a3f77807569f57ddb6d9b8e7ace3419bc6d
cd .worktrees/reproduce-skill-pilot
mkdir -p .artifacts/skill-source-307190f
git archive 307190f6fa3a394c668bac3c0fcc6cacfeb7b4a3 | \
  tar -x -C .artifacts/skill-source-307190f
node scripts/skill-eval.mjs \
  --skills-root "$PWD/.artifacts/skill-source-307190f" \
  --skill ui-ux-design --runs 3 \
  --out .artifacts/skill-eval/hard-ui-ux-design
```

Use a different branch/worktree name if that reproduction path already exists; preserve any existing results. Repeat the evaluation command for the other four skill names. This is a new replication, not recovery of the original scores: model services and global instructions may have changed, and the original raw manifests remain the authority for that run. The manifest records case and skill hashes, instruction-file hashes, protocol and source path. Answers, event streams, judges and blinding keys are checkpoints. Repeating the command resumes missing steps; it does not rerun saved failures. Changed inputs require a new output folder. Do not delete unfavorable checkpoints or merge differing experiments into one mean.

Live runs consume agent quota: ordinarily two answer calls plus one judge call per repetition. They must never run in CI or hooks. Offline tests use fake runners and enforce the repository coverage gate. Do not commit raw `.artifacts/` records or sensitive task data.

## Expanded study for Codex and Claude

Status: the adapter and offline tests are implemented in PR #43, with one successful paired smoke test per answer engine and a separate Claude judge smoke test. These validate tooling, not full-catalog effectiveness. The 90 study cases are in PRs #44–#46. Codex completed all 30 batches: 262 valid pairs, eight invalid pairs, and valid evidence for 89 of 90 cases. The report records the final primary results and the remaining domain-modeling evidence gap. Claude hit its five-hour quota limit on its first study answer. The owner subsequently authorized Codex-only continuation and explicitly reserved Claude for other projects: Claude must not resume automatically at quota reset. Its failed attempt is retained.

1. **Inventory:** enumerate all source directories containing `SKILL.md`. The initial inventory has 30. Deduplicate plugin copies and exclude third-party/built-in skills. Record the source revision and hashes.
2. **Shared cases:** predefine three representative, standards- or owner-policy-grounded cases per skill before seeing the expanded results. Use the same cases for both agents. Do not select different favorable tasks for each agent. Include concrete artifacts, edge conditions and observable failure modes. Prior pilot cases retain their known selection history.
3. **Runtime support:** protocol 3 supports both CLIs. Claude answers advertise only Read; startup and actual tool-use events are checked, automatic skills/MCP are disabled, and only the treatment receives the skill-directory grant. Both runtimes must show a successful read of the specified SKILL.md for treatment; contaminated baselines are rejected. Judges use strict structured output and no ordinary tools. Raw events are preserved. These checks do not make the two runtimes identical.
4. **Comparable conditions:** keep the model, reasoning settings, tools, global policy and source version fixed within each agent's paired comparison. Record resolved model identities and CLI versions. Score Codex and Claude separately; their different runtime environments are not a controlled head-to-head model contest.
5. **Judging:** use a separately recorded blind judge configuration consistently across conditions and agents. Validate schema and no-tool behavior. Explain that a common judge can still favor one model's output style. Review concrete harmful findings against the actual answer and external authority.
6. **Repetitions:** three cases × three repetitions × two answer conditions × two agents × 30 skills = 1,080 answer calls. One judge per pair adds 540 calls, before smoke tests or explicitly recorded recovery experiments.
7. **Scheduling:** use small, resumable batches with low total concurrency. Preserve every first attempt and invalidity reason. If infrastructure failures require a separate recovery experiment, predeclare its scope, preserve both attempts and report recovery results separately. Never silently keep only the best or valid-looking retries.
8. **Operational skills:** use supplied fixtures and concrete proposed commands/plans for cloud, GitHub and delivery tasks. No real deployment, privileged mutation or external messaging is implied by evaluation authorization. Distinguish a correct plan from verified real-world execution.
9. **Reporting:** include every inventory skill, with separate Codex and Claude scores, case coverage, invalid counts, specific improvements/regressions and a keep/improve/retire recommendation with confidence. Mark unmeasured and ceiling-limited results explicitly. A negative result for one agent is not automatically a recommendation for the other.
10. **Communication:** maintain an executive summary and a technical evidence appendix. Explain outcomes in ordinary language. An exhaustive inventory does not make every conclusion certain: missing data, high baselines and small samples remain limitations.

### Frozen campaign design

- Source revision: `307190f6fa3a394c668bac3c0fcc6cacfeb7b4a3`; skills are copied from that Git revision into an ignored snapshot.
- Harness revision: `06e94170da08424d4d8f6e72780579deb65b4b45` (PR #43). Frozen case revisions: architecture `88ed3884cc34501eb7f381c53202c5dc1d36d43b`, platform `e1a4500b78c68eeb3d03cbc8b9ded9cadf5bcae9`, delivery `05d06fc0c7c6ab2651df32b4fccebe4372dbf4f0`. Later case-PR maintenance did not change these case inputs.
- Global instruction SHA-256 values: Codex `66a8684bfe1d93e2d01533fcfc366355d6a006c471c08f672a01dc8413f939b1`; Claude `84d23ee42e99076b2b43de9e5fde808af6f00dec1b1bdc2ac5cc44adb42a5c8c`. Both match the corresponding `global-instructions/` files at the frozen source revision. The Codex CLI version is `0.177.1`; the recorded Claude version is `2.1.341`.
- Cases: 30 unique source skills × three `study-*` cases, six points each. These predefined cases are distinct from the failure-selected pilot. Mandatory implementation skills were read during tooling work, so case authoring is not fully blinded.
- Authorities: public technical/legal standards or the explicitly permitted, pinned global owner policy. Owner policy is independent of skill wording but is not an external organization’s standard; policy adherence and general best practice must not be conflated.
- Answer models: Codex `gpt-6-astra`; Claude `claude-opus-5-5`. Common blind judge: Codex `gpt-6-astra`. All use medium effort. CLI versions and hashes are captured before execution.
- Each agent has its own paired baseline/treatment results. The original design alternated agent order across alphabetically sorted skills. After the Claude quota halt, the owner authorized continuing only Codex; this operational amendment is recorded separately without changing cases, skill source, models or completed results. X/Y order alternates by repetition as in the harness; with three repetitions the presentation order is not perfectly balanced.
- Three repetitions per case. The first batches ran one live call at a time. To reduce elapsed time, the remaining Codex batches were later divided into three disjoint queues, allowing at most four live calls while the original batch finished, then three. The scheduling amendment is recorded in `parallel-schedule.json`; task, source, model and scoring inputs are unchanged. Existing output locks prevent duplicate work. Do not treat timing across these scheduling phases as a controlled latency comparison.
- After repeated 429 errors, a further scheduling amendment resumed Codex serially with a 30-second cooldown between live calls, following approximately one hour without evaluation calls before the launch request. The amendment is recorded in `serial-continuation.json`. Existing invalid checkpoints remain excluded and are not retried. Models, prompts, cases and scoring remain frozen.
- A shared failure marker stops the parallel queues before further calls after an invalid completion; in-flight calls finish and preserve their outputs. Preserve failed checkpoints and inspect the reason before any recovery. A stopped campaign is incomplete, not evidence that unattempted skills failed.
- Working artifacts: `.worktrees/dual-agent-skill-eval/.artifacts/catalog-study/`, including frozen cases, source, design, runtime identities and per-engine results. Nothing in that directory is committed.

The skill content is held fixed during measurement. Improvements should be separate changes followed by new measurements using a frozen case set, so that before/after differences have an interpretable cause.

Skill files, cases and global instruction hashes are fixed; this does not freeze every outside reference. Some answers consulted web pages or existing local reference-repository checkouts. Their complete contents were not all snapshotted. A later replication can therefore differ even with the same skill and case revisions.

### Repeating the expanded Codex comparison

Use Node 22 and fetch PRs #43–#46 into your clone so the pinned commits above are available. Create a fresh worktree at the harness revision, then add the frozen cases and skill source:

```sh
git worktree add -b test/reproduce-catalog .worktrees/reproduce-catalog \
  06e94170da08424d4d8f6e72780579deb65b4b45
cd .worktrees/reproduce-catalog
git archive 88ed3884cc34501eb7f381c53202c5dc1d36d43b evals | tar -x
git archive e1a4500b78c68eeb3d03cbc8b9ded9cadf5bcae9 evals | tar -x
git archive 05d06fc0c7c6ab2651df32b4fccebe4372dbf4f0 evals | tar -x
mkdir -p .artifacts/frozen-source
git archive 307190f6fa3a394c668bac3c0fcc6cacfeb7b4a3 | \
  tar -x -C .artifacts/frozen-source
node scripts/skill-eval.mjs \
  --skills-root "$PWD/.artifacts/frozen-source" --skill ui-ux-design \
  --case-prefix study- --runs 3 --concurrency 1 \
  --engine codex --judge-engine codex \
  --model gpt-6-astra --judge-model gpt-6-astra \
  --effort medium --judge-effort medium \
  --out .artifacts/replication/ui-ux-design
```

Repeat with each desired skill name and a distinct output directory. This is a new, quota-consuming replication, not a way to overwrite original invalid runs. Record current CLI versions and global instruction hashes and compare them with the frozen values before interpreting differences. If the recorded model is unavailable, stop and declare a new experiment rather than silently substituting another model. The raw CLI command does not reproduce the campaign controller’s cooldown/failure-stop scheduling; those operational amendments are recorded above. It invokes only Codex.

## Supplementary verification of generated answers

On 12 December 2026, after scoring, the two self-contained Node code blocks from repository-bootstrap / study-required-gates / repetition 1 / with-skill were inspected, copied unchanged into ignored artifacts, and executed with Node v22.24.0. No dependencies or network were used. Its supplied 17 tests produced 16 passes and one failure; a separate invocation showed that an all-unselected/all-skipped manifest passes the aggregate. A read-only Git command from a nested snapshot directory also resolved the enclosing checkout, supporting the staged-root finding in repetition 3. Logs and extracted snippets are under `catalog-study/manual-checks/bootstrap-gates-run1/`.

These are post-hoc verification checks of specific reported defects, not a second scoring system or a claim that all generated answers were executed. Original answers, judgments and primary scores remain unchanged. The failing generated-answer test is separate from the repository’s passing validation hook.

## References and evidence quality

- [Pilot report](skill-evaluation-report.md) and [PR #41](https://github.com/tinyrobotcompany/custom-skills/pull/41): observed outcomes and selection decisions.
- [README evaluation instructions](../README.md#measuring-whether-a-skill-helps): current supported commands and runtime constraints.
- [Skill-quality rubric](skill-rubric.md): background guidance and its Anthropic/OpenAI sources; distinct from per-case scoring checklists.
- `scripts/skill-eval/`: executable protocol, scoring and evidence validation.

**Verified:** recorded pilot outputs, local test results and checks on the cited revision. **Derived:** recommendations based on those observations. **Unverified:** Claude effectiveness, the missing domain-modeling shipment case, automatic skill activation and broad real-world benefit. Completion of all batches does not remove these limits. No claim of production, device or cloud validation follows from a text-only answer score.

## Post-study citation maintenance

On 13 December 2026, PR #41 replaced six home-directory authority references in the ethical-hacking pilot cases with the public URL of the same policy at source revision `307190f6fa3a394c668bac3c0fcc6cacfeb7b4a3`. Tasks, checklist points and recorded scores were unchanged. This portability correction changes case-file hashes; the original frozen case revision and raw records remain the authority for the reported experiment. Do not resume historical outputs using the revised files.
