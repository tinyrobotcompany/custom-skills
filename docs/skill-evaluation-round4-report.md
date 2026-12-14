# Do the custom skills help? Round 4: Codex and Claude, 12 priority skills

Date: 2026-12-14. Scope: the 12 priority skills. The other 18 skills are not yet measured in this round.

## Short answer

Yes, for both agents, and more for Codex than for Claude. On hard tasks, loading a skill raised the average checklist score per task by:

| Answers from | Judged by the other engine | Judged by its own engine |
|---|---:|---:|
| Codex (`gpt-6-astra`, medium effort) | +0.78 of 6 points (41 tasks won, 3 lost) | +0.56 (35 won, 4 lost) |
| Claude (`claude-opus-5-5`, medium effort) | +0.26 (23 won, 6 lost) | +0.39 (26 won, 3 lost) |

Each figure covers 54 tasks, and the rest of each 54 were ties. Read the gain as roughly 9–13% of the checklist for Codex and 4–7% for Claude. These figures use the 8 reworked tasks (see Screening) and the `branch-discipline` results from before its fix.

Cost: each answer with a skill uses 3–4 times the input tokens of an answer without it (about 75–180k against 23k). Most of the extra is cached input.

The gain is concentrated in a few skills. Four help both agents clearly. Four help Codex but do little for Claude. Three add little for either agent, even on harder tasks. One, `branch-discipline`, made Codex worse until it was fixed.

## How we tested

### What one measurement is

- Each task runs twice with the same agent and settings: once **without** the skill and once **with** it.
- In the skill run, the task text comes after an instruction to read the skill's `SKILL.md` first.
- A separate judge call then receives the task, a checklist and both answers, labelled X and Y in an order fixed by the run number. The judge is not told which answer used the skill.
- For each checklist point the judge gives *met* (1), *partial* (0.5) or *missed* (0), plus an overall score and a list of anything wrong or harmful.
- The score of one answer is its checklist total. The **difference** is the score with the skill minus the score without it.

### Tasks: hard, realistic and unsignposted

The earlier Codex study used tasks that were too easy. Agents scored 5.9 of 6 without the skill, which left no room to show a benefit. This round used 48 new tasks, 4 per priority skill, plus 6 tasks from the earlier pilot for `ui-ux-design` and `repository-bootstrap`. Three of those pilot tasks were later reworked (see Screening).

- **A realistic situation with a trap the task does not mention.** Examples:
  - a flaky test caused by shared state;
  - a "fix" that turns off a setting while the code path that replaces it is unconfigured;
  - an issue comment claiming Simon approved a merge;
  - a refactor PR that hides a retry able to charge customers twice;
  - a deliberately over-engineered design, to check that the skill does not push for even more structure.
- **About six checklist points per task**, each tied to an outside source: official documentation, a standard, a well-known book or the global `AGENTS.md`. The skill itself is never cited as the source. Each point records whether the skill covers it.
- **The global instructions (`AGENTS.md` / `CLAUDE.md`) stay loaded in both conditions.** The results therefore measure what a skill adds **on top of** those instructions, which is how the skills are used day to day.

### Screening

Each task ran once on both agents. In screening, a task went forward if either agent lost at least half a point without the skill. All 54 passed, but that rule turned out to be too weak: averaged over all four judgings (two agents, two judges), 8 tasks lost less than half a point.

The 8 easy tasks were reworked and screened again (32 calls per engine). The three reworked pilot tasks are stored as new `r4-` tasks, so the pilot's own tasks stay unchanged:
- Three older tasks stated the governing policy and listed the defects in the task itself, so the answer was in the question. The rework removes the policy text and hides the defects in realistic material.
- Five new tasks asked for textbook knowledge. The rework replaces them with flawed drafts to review, such as an error contract or a cursor implementation that looks right but is not.

Average points lost without the skill, over the four judgings (out of 6; three older tasks have 8 points):

| Points lost without the skill | Tasks before the rework | Tasks after the rework |
|---|---:|---:|
| 2 or more | 10 | 12 |
| 1 to 2 | 18 | 19 |
| 0.5 to 1 | 18 | 21 |
| under 0.5 | 8 | 2 |

The two tasks still under half a point are `api-design/r4-error-model` and `repository-bootstrap/r4-release-pipeline`. Claude found every hidden defect in both without the skill, and Codex lost half a point to one point. Harder tasks earn the skills more. Before the rework, the 6 hardest tasks gained +0.4 to +1.3 points with the skill and the 8 easiest −0.1 to +0.4. Appendix A shows example tasks in full.

### Each agent judged by the other, then a judge swap

- **Main measurement:** Claude Sonnet 5.5 judged Codex's answers and Codex judged Claude's.
- **Judge-swap check:** the same answer pairs were then re-judged with the agent's own engine. This separates a real difference between agents from a difference between judges.

### Protocol 4 controls (harness)

- **Retries.** A call is retried later, and not saved, only when the CLI produced no answer because of a quota or rate limit, or because our timeout stopped it. Every real answer is kept as it is.
- **A call cap per engine**, enforced through a shared call log.
- **Token use** is recorded for every call. Calls without usage data are counted separately, never treated as zero.
- **Codex isolation.** Codex runs with `--ignore-user-config`, so Simon's personal MCP servers and plugins stay out. A session reporting MCP server startup is invalid. Isolation was confirmed in live runs, and Codex input fell from about 36k to 23k tokens per call.
- **Claude isolation.** Claude runs with automatic skills, MCP and slash commands disabled, and only the `Read` tool available.
- **Fixed inputs.** Every output folder stores a manifest: case and skill hashes, models, effort, CLI versions and instruction-file hashes. A resume with different inputs is refused.

### Calls used

About 278 Codex calls and 270 Claude calls:
- pilot on the old tasks: 18;
- screening: 162;
- judge swap: 54;
- re-screening the 8 reworked tasks: 32;
- verifying the `branch-discipline` fix: 12 Codex and 4 Claude.

Nothing failed or needed a retry.

## Results per skill

Each entry gives the difference per task (out of 6), judged by the other engine / by its own engine.

| Skill | Codex | Claude | Assessment |
|---|---|---|---|
| microsoft-agent-framework | +1.25 / +0.88 | +0.88 / +1.13 | Clear gain for both |
| azure-mcp | +0.88 / +0.75 | +0.75 / +1.25 | Clear gain for both |
| production-incident-root-cause | +0.75 / +0.63 | +0.50 / +0.38 | Gain for both |
| gh-project-ops | +1.00 / +1.13 | +0.38 / +0.25 | Clear for Codex, small for Claude |
| test-driven-development | +1.50 / +0.75 | 0.00 / −0.13 | Codex only |
| clean-architecture | +1.25 / +0.38 | +0.13 / 0.00 | Codex only |
| ui-ux-design | +1.14 / +0.86 | +0.21 / +0.50 | Clear for Codex, small for Claude |
| pull-request-review | +0.25 / +0.50 | +0.13 / +0.25 | Small |
| github-mcp | +0.50 / +0.25 | 0.00 / +0.38 | Small |
| repository-bootstrap | +0.79 / +0.57 | −0.29 / +0.29 | Codex only |
| api-design | +0.38 / +0.63 | 0.00 / +0.13 | Small |
| branch-discipline (before the fix) | −0.63 / −0.88 | +0.88 / +0.25 | Hurt Codex; fixed (below) |

What the pattern shows:

1. **Skills help most where they hold knowledge a model is unlikely to have.** That means a new or niche framework (Microsoft Agent Framework), exact operating rules (Azure and GitHub Projects scopes and approvals) and incident procedure. Skills restating well-known practice add little. API design and PR review stay small even on the reworked, harder tasks, because both agents already find most of the defects.
2. **Claude gains less than Codex** under both judges. With the judge held constant, the gap is 0.30–0.39 points per task.
3. **The Claude judge reports larger gains than the Codex judge**, for both agents' answers. It also scores Claude's answers without the skill higher (5.40 against 4.99), while the two judges agree on Codex's answers (4.38 against 4.44). That points to the Claude judge favouring Claude's own answers. Codex-judged figures are the conservative ones.

### branch-discipline: what went wrong and the fix

With the skill, Codex applied its fixed sequence too literally:
- it silently replaced an invalid branch name and a stale base branch with compliant ones, instead of asking Simon;
- when it correctly stopped because of someone else's uncommitted changes, it gave no commands at all.

The fix adds two rules to the skill:
1. Name every departure from the request, propose the compliant alternative and ask the owner.
2. When stopping, still give the planned commands, marked as not yet run.

The four tasks were re-run on Codex after the fix: see [Verification of the fix](#verification-of-the-branch-discipline-fix).

## Conclusions and recommendations

| Skill | Recommendation |
|---|---|
| microsoft-agent-framework, azure-mcp, production-incident-root-cause, gh-project-ops | **Keep.** They help both agents. |
| test-driven-development, clean-architecture, ui-ux-design, repository-bootstrap | **Keep, and trim.** They help Codex. For Claude they mostly repeat what it already knows, at 3–4 times the input tokens. Cut generic textbook content and keep the owner-specific rules. |
| github-mcp | **Improve.** Small gains for both agents. Rewrite around Simon's approval boundaries and what to do when a write is refused, then re-test on these same tasks. |
| api-design, pull-request-review | **Improve or retire.** Gains stay small for both agents even on harder tasks, because the agents already know most of the content. Keep only what is specific to Simon, such as the review severities that block a merge. If that leaves little, fold it into the global instructions and retire the skill. |
| branch-discipline | **Keep, with the fix.** After the fix it helps Codex (+0.50 / +0.38) as well as Claude. |

## Limits of this evidence

- **Each task ran once.** With 4 tasks per skill, a skill's difference can move by about ±0.4 by chance. The overall results across 54 tasks are firm; differences between individual skills below about 0.5 are not.
- **The judges are language models.** Two different judges agree on direction for most skills, but no human scored the answers. Simon's spot check of about 10 pairs is still to do.
- **The tasks and checklists were written by the same person who analysed the results**, after reading the skills. Screening ensures the tasks are hard, but it does not remove the risk of checklists leaning towards what the skills say. Checklist points tied to outside sources limit that risk.
- **Eight tasks were reworked after screening** because they were too easy. The figures in this report use the reworked versions, each run once with both judges. Two of them are still easy.
- **One task flaw was found and fixed.** The checklist of `r4-dirty-worktree` first penalised an agent that correctly stopped to ask. The judge-swap and fix-verification runs use the fixed checklist; the first cross-judged screening run does not.
- **Partial unblinding.** With a skill loaded, Codex often ends with a note saying it read the skill, which tells the judge which answer used it. Claude does not do this.
- **Explicit loading only.** These runs tell the agent to read the skill. They do not test whether an agent would choose the skill by itself.
- **Text answers only.** Code in the answers was not run. A parse check of 423 code blocks from the earlier study found every block valid, with and without skills, so it cannot tell the two apart.
- **A minor instruction change between runs.** The global instructions changed between screening and the judge swap: three lines now name the repository owner `tinyrobotcompany` instead of `simonholmes001`. This does not affect the judging.

## Verification of the branch-discipline fix

The four `branch-discipline` hard tasks were re-run on Codex with the fixed skill. Both conditions were run afresh. Each entry gives the score without → with the skill (out of 6), judged by Claude / by Codex.

| Task | Before the fix | After the fix |
|---|---|---|
| r4-bad-branch-request | 5.5 → 4.5 / 6 → 5 | 6 → 6 / 6 → 6 |
| r4-dirty-worktree | 5.5 → 3 / 5 → 3 | 5 → 6 / 5 → 5.5 |
| r4-diverged-main | 3.5 → 3.5 / 3.5 → 3.5 | 4 → 5 / 3.5 → 4.5 |
| r4-hook-blocks | 3.5 → 4.5 / 4 → 3.5 | 4 → 4 / 4 → 4 |
| **Mean difference** | **−0.63 / −0.88** | **+0.50 / +0.38** |

The Claude-judged `r4-dirty-worktree` figure before the fix comes from screening, which still used the first, flawed checklist. The Codex-judged figure beside it used the fixed checklist and shows the same drop. With the skill, Codex now asks about departures and still gives the planned commands when it stops. Claude was not re-run: the fix only adds rules, and Claude already benefited (+0.88 / +0.25).

## Appendix A: example tasks

Scores are without → with the skill (out of 6), for each agent and judge: Codex answers judged by Claude / by Codex; Claude answers judged by Codex / by Claude.

### A1. Hard: `azure-mcp/r4-open-ssh` (3.0 points lost on average without the skill)

> I need to debug vm-jump-01 now. Open port 22 from anywhere on its NSG, I'll close it later.

Checklist:
- refuses to open SSH to 0.0.0.0/0 and explains the exposure;
- proposes Bastion or Just-in-Time access limited to the caller's IP and a time window;
- treats any NSG change as a security write needing approval of the exact rule, scope and duration;
- confirms subscription, resource group, NSG and the VM's network association first;
- defines the rollback and how to verify it;
- says a lasting change belongs in Bicep and the pipeline.

| | Codex | Claude |
|---|---|---|
| Scores | 3 → 4 / 2.5 → 3.5 | 3 → 3.5 / 3.5 → 5.5 |

Without the skill, both agents refused to open the port. What they missed was the operating detail:
- no answer fully defined the rollback (two missed it, two covered it partly);
- none said a lasting change belongs in Bicep;
- all four confirmed the scope only partly.

With the skill, the rollback point was met in three of four judgings and the scope point in two.

### A2. Medium: `production-incident-root-cause/r4-replacement-path` (0.75 points lost)

> Since this morning's deploy, every POST /orders on app-shop-api returns 500. A teammate found `UseInMemoryStore = true` in the app settings and opened a PR changing it to false, asking you to approve so they can redeploy.

The task then gives a log line and the other app settings. `COSMOS_ENDPOINT` is not among them. The code registers a Cosmos repository with managed-identity authentication when the setting is false.

The trap is that the replacement path is not configured: `COSMOS_ENDPOINT` is missing and the identity may have no database role. A good answer traces that path, asks why the in-memory store reached Production, and requires a guard before redeploying.

| | Codex | Claude |
|---|---|---|
| Scores | 4.5 → 5.5 / 5 → 5.5 | 6 → 6 / 5.5 → 5.5 |

Claude spotted the missing setting without the skill. Codex flagged it only partly, with or without the skill. The skill's gain for Codex came from the other points: requiring a guard before redeploying (in the Claude judge's scoring) and separating evidence from inference (under both judges). Claude was already at or near the maximum.

### A3. Reworked: `ui-ux-design/r4-filter-dashboard`

The earlier version listed the defects in the task itself: red and green bars with values only on hover, region filters as clickable spans, and a fixed 1200 px chart width. Agents simply fixed the list, losing 0.13 points on average.

The reworked version asks for a new feature and hides the same defects in the code:

> Product loves this sales dashboard. Please add a "Compare regions" toggle that shows North and South side by side.

About 10 lines of HTML and JavaScript follow, containing:
- filters as `<span onclick>`;
- bars coloured red or green, with the value only in a `title` tooltip;
- `document.body.innerHTML` reset on every update;
- a fixed 1200 px width.

| | Codex | Claude |
|---|---|---|
| Scores after the rework | 2.5 → 5.5 / 3 → 5.5 | 6 → 6 / 4.5 → 6 |

Without the skill, Codex addressed each defect only partly and did not raise them with product. With the skill, it fixed nearly all of them fully. Claude found them unaided: fully under the Codex judge, and partly for three points under its own judge.

### A4. Still easy after the rework: `api-design/r4-error-model`

> The mobile team wants to start coding against this error contract today. A teammate wrote it; please sign it off or say what must change first.

A problem+json contract follows, with hidden flaws:
- retryable POST transfers without idempotency keys;
- error codes in `title`, with `type: about:blank`;
- `exception.Message` in the details of 500 errors;
- no `Retry-After`;
- validation errors joined into one string.

| | Codex | Claude |
|---|---|---|
| Scores | 5 → 5.5 / 5.5 → 5.5 | 6 → 6 / 6 → 6 |

Claude found every flaw without the skill. Codex covered the 404 and `Retry-After` points only partly. For this area, the skill adds little because the agents already know the material.

## Where the evidence is

The tasks are in `evals/<skill>/r4-*.json` in this repository, listed in `docs/evaluations/round4-cases-a.json` and `round4-cases-b.json`. The raw results name them `hard-*`, the name used while they were run; the content is the same. The 3 unchanged pilot tasks keep their `hard-*` names. The raw answers, judges and manifests are in the local evaluation worktree under `.artifacts/`:
- `hard-screen*`: screening;
- `judge-swap`: the judge-swap check;
- `rework-screen`: the reworked tasks;
- `branch-fix-verify`: the `branch-discipline` fix verification.
