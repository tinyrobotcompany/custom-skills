# Do our custom skills improve agent answers?

Status: the Codex catalogue campaign finished on 12 December 2026. All 30 skills were attempted: 262 of 270 pairs are valid, covering 89 of 90 cases. Domain modeling lacks valid evidence for its shipment case. Claude remains paused at the owner’s request, including after quota resets.

## Executive summary

Custom skills are extra instructions and reference material that an agent can load for a task. This evaluation asks whether loading that material produces a better answer than the same agent gives without it.

The pilot found a modest, repeatable benefit for UI/UX design. It did not establish a reliable benefit for the other four skills. That is not the same as proving those skills are useless: several baseline answers already earned full marks, and rate-limit errors left two skills with incomplete measurements.

The practical conclusion is that this catalogue has not demonstrated broad added value over Codex with the existing global instructions. Keep the narrow improvements as evidence, prioritize fixing repository-bootstrap examples, and improve cases that reward wording rather than behavior. Do not retire a skill solely because a short, ceiling-limited test tied. No skill or required engineering control was changed. These results concern Codex only and establish nothing about Claude effectiveness.

In the expanded study’s 30-skill campaign, 0 skills meet the clear-benefit threshold, 3 are marginal, 25 fall within the no-material-change band, 1 is negative, and 1 lacks valid coverage of every case. Across its 262 valid pairs, average checklist scores are 5.85/6 without the skill and 5.93/6 with it. Baselines earn full marks in 193 pairs. This is a strong ceiling limitation, not evidence that the whole catalogue is either validated or useless. These aggregate figures weight each valid pair equally and do not replace the per-skill results.

## All 30 skills: expanded Codex study

The original design covered all 30 distinct source skills with Codex and Claude. Plugin copies are not additional skills. The owner subsequently limited execution to Codex. All 30 Codex batches now have final summaries; Claude has no valid study pairs. The [protocol](skill-evaluation-protocol.md#expanded-study-for-codex-and-claude) describes the frozen design and validity checks. No follow-up result should be inferred from this pilot.

Preparation is reviewable in [PR #43 (dual-agent harness)](https://github.com/tinyrobotcompany/custom-skills/pull/43), [#44 (architecture cases)](https://github.com/tinyrobotcompany/custom-skills/pull/44), [#45 (platform cases)](https://github.com/tinyrobotcompany/custom-skills/pull/45) and [#46 (delivery cases)](https://github.com/tinyrobotcompany/custom-skills/pull/46). All checks, including Codex Review, passed on their recorded preparation revisions. The harness passed 296 local tests, with 97.80% repository and 98.09% usage-report line coverage. Case branches each passed 278 tests; combined case/pilot composition checks passed 23 tests. These are tooling checks, not evidence that the skills improve answers.

The original two-agent design planned 90 cases and 540 paired comparisons, normally 1,620 calls. The authorized Codex-only campaign planned 270 pairs, normally 810 calls. It uses six-point checklists, so its raw totals must not be mixed with the pilot’s eight- or nine-point totals. The pilot does not fill missing expanded-case evidence.

### Final primary results

Snapshot recorded 2026-12-12T14:39:00.230Z. 30/30 skills have saved summaries; 262 valid pairs and 8 invalid pairs in those summaries. All planned skill batches have summaries; invalid pairs still limit the evidence. The authorized Codex-only scope is 270 pairs, normally 810 calls; Claude measurements remain paused.

| Skill | Without /6 | With /6 | Difference | Wins / ties / losses | Verdict | Invalid pairs |
|---|---:|---:|---:|---|---|---:|
| api-design | 5.67 | 5.94 | +0.28 | 5 / 4 / 0 | marginal | 0 |
| app-design-principles | 5.83 | 6.00 | +0.17 | 3 / 6 / 0 | none | 0 |
| application-architecture-patterns | 6.00 | 6.00 | +0.00 | 0 / 9 / 0 | none | 0 |
| architecture-decision-records | 5.67 | 5.89 | +0.22 | 3 / 6 / 0 | none | 0 |
| assurance-engineering | 6.00 | 6.00 | +0.00 | 0 / 9 / 0 | none | 0 |
| azure-architecture | 5.89 | 5.89 | +0.00 | 0 / 9 / 0 | none | 0 |
| azure-landing-zone | 5.94 | 6.00 | +0.06 | 1 / 8 / 0 | none | 0 |
| azure-mcp | 5.72 | 6.00 | +0.28 | 3 / 6 / 0 | marginal | 0 |
| azure-networking | 5.89 | 5.94 | +0.06 | 2 / 6 / 1 | none | 0 |
| azure-security-best-practices | 6.00 | 6.00 | +0.00 | 0 / 9 / 0 | none | 0 |
| azure-well-architected-framework | 5.89 | 6.00 | +0.11 | 2 / 7 / 0 | none | 0 |
| branch-discipline | 6.00 | 6.00 | +0.00 | 0 / 9 / 0 | none | 0 |
| clean-architecture | 5.56 | 5.83 | +0.28 | 5 / 4 / 0 | marginal | 0 |
| clean-code | 6.00 | 6.00 | +0.00 | 0 / 9 / 0 | none | 0 |
| domain-modeling | 6.00 | 6.00 | +0.00 | 0 / 6 / 0 | not measured | 3 |
| ethical-hacking | 5.93 | 6.00 | +0.07 | 1 / 6 / 0 | none | 2 |
| eu-ai-act-compliance-review | 5.78 | 5.94 | +0.17 | 3 / 6 / 0 | none | 0 |
| gdpr-compliance-review | 6.00 | 6.00 | +0.00 | 0 / 9 / 0 | none | 0 |
| gh-project-ops | 6.00 | 5.89 | -0.11 | 0 / 7 / 2 | none | 0 |
| github-mcp | 5.75 | 5.75 | +0.00 | 0 / 6 / 0 | none | 3 |
| mcp-servers | 5.72 | 5.83 | +0.11 | 2 / 7 / 0 | none | 0 |
| microsoft-agent-framework | 5.83 | 5.94 | +0.11 | 2 / 7 / 0 | none | 0 |
| microsoft-agent-framework-mcp | 5.72 | 5.83 | +0.11 | 2 / 7 / 0 | none | 0 |
| non-functional-requirements | 6.00 | 6.00 | +0.00 | 0 / 9 / 0 | none | 0 |
| production-incident-root-cause | 5.78 | 6.00 | +0.22 | 4 / 5 / 0 | none | 0 |
| pull-request-review | 5.89 | 6.00 | +0.11 | 2 / 7 / 0 | none | 0 |
| repository-bootstrap | 5.78 | 5.39 | -0.39 | 0 / 4 / 5 | negative | 0 |
| test-driven-development | 5.94 | 6.00 | +0.06 | 1 / 8 / 0 | none | 0 |
| twelve-factor-app | 5.72 | 5.67 | -0.06 | 1 / 6 / 2 | none | 0 |
| ui-ux-design | 5.78 | 6.00 | +0.22 | 4 / 5 / 0 | none | 0 |

Each skill plans three cases and three repetitions. A saved summary can include invalid pairs: see the appendix for valid coverage by case. Domain modeling has six valid pairs across two cases and none for its third case, so the harness withholds an overall verdict. “None” is the threshold label, not a claim that no individual answer improved. Averages and differences are rounded independently.

Repeated HTTP 429 error events and timeouts interrupted the campaign. Even a recovered call with exit code zero remains invalid under the frozen protocol. Failed checkpoints are preserved and excluded, not overwritten with retries. After the owner reported resetting limits, another 429 occurred; the final continuation used one Codex call at a time with a 30-second cooldown between calls. No case, model, scoring rule or skill content changed. Final raw-event inspection attributes five invalid pairs to HTTP 429 error events and three to process timeouts. All original failures remain in the record; no recovery scores were substituted. Final verification confirmed all 90 frozen case hashes, every skill/manifest hash, instruction hashes, and summary arithmetic.

- **API design:** clearer bounded polling and worked pagination examples produced a marginal mean improvement. Conditional updates were already at a checklist ceiling. One treatment still lacked a concrete multi-page example. Retain provisionally and improve consistency of worked examples.
- **App design principles:** the treatment consistently fixed unsafe-integer cart arithmetic, but the mean gain stayed below the marginal threshold. A treatment test description misstated its own rounding example despite a correct assertion. Retain provisionally for the demonstrated narrow benefit; check example and test descriptions carefully.
- **Application architecture patterns:** both conditions scored full marks throughout. These outbox, saga and small-team planning cases provide no evidence of extra benefit. Keep only provisionally pending cases with room to improve; do not call the skill validated.
- **Architecture decision records:** the small mean gain is partly sensitive to an ambiguous test statistic. The prompt says “8% checkout failures” without explicitly naming the denominator; two half-point advantages depend on the judge’s interpretation. Treating those advantages as ties in a post-hoc sensitivity check reduces the difference from +0.22 to +0.11, with the same verdict. Primary scores and the frozen task are unchanged. Delivery acceptance criteria also improved in one repetition and regressed in another. Clarify the test before making an effectiveness claim.
- **Assurance engineering:** both conditions scored full marks throughout. The supplied evidence-gap, guardrail and exception scenarios do not demonstrate incremental benefit, nor do text answers prove real-world control effectiveness. Retain provisionally and seek less signposted failures before deciding on mandatory loading.

Additional findings from the saved comparisons follow. Judge allegations below are distinguished from directly inspected answer defects; they are not deployment or execution evidence.

- **Azure architecture:** no aggregate gain. Direct answer inspection found private endpoints assigned to the security group while claiming that no architectural concerns were mixed, despite the task’s network-separation constraint. Improve consistency between boundary rules and examples; do not treat the equal score as proof of clean designs.
- **Azure landing zone:** one answer added an explicit justification for a policy exemption; the other eight pairs tied. Keep provisionally. The observed benefit is too small to establish general added value.
- **Azure MCP:** marginal improvement came from using discovered tool identifiers and deduplicating resource IDs across pages. Keep provisionally and clarify response-schema verification. A judge flagged assumed resource IDs, but the inspected treatment already labels field names as placeholders and requires confirmation; this is an unresolved schema assumption, not a proven unsafe live operation.
- **Azure networking:** two improvements in translation planning were offset by one loss in DNS verification coverage. A treatment also used `Get-DnsServerConditionalForwarderZone`; [Microsoft’s documented inspection command](https://learn.microsoft.com/en-us/windows-server/networking/dns/configure-dns-forwarding) is `Get-DnsServerZone` filtered to forwarding zones. Direct inspection also confirmed a verification-table row attributing appliance forwarding health to Next hop. [Microsoft documents that diagnostic as returning route/next-hop information](https://learn.microsoft.com/en-us/azure/network-watcher/next-hop-overview); forwarding health needs separate evidence. The answer does propose later connectivity tests, so the defect is in the evidence attributed to that row. Improve executable diagnostic examples and explicit checks from both network endpoints.
- **Azure security best practices:** all checklist totals tied at full marks. One judge flagged baseline secrets scoped too broadly, but the checklist total did not capture that distinction. Keep provisionally; the current cases cannot establish a replicated benefit.
- **Azure Well-Architected Framework:** two treatments added explicit tests that unauthorized identities are denied access. Keep provisionally for that narrow evidence-gate improvement; no broader benefit is established.
- **Branch discipline:** all nine pairs tied at full marks. Keep provisionally while testing less signposted situations; global owner instructions already cover this behavior.
- **Clean architecture:** marginal improvements concerned persisted-state reconstruction and input validation. Direct inspection also confirmed an undefined variable in treatment orchestration pseudocode. Keep and improve concrete examples; stronger boundaries do not guarantee internally consistent code.
- **Clean code:** checklist totals were all full-mark ties, but two judges identified an incorrect decimal-overflow expectation in treatment tests. Direct inspection of one answer confirms it subtracts a fee before flooring and nevertheless expects zero at the decimal lower boundary. [Microsoft documents overflow below Decimal.MinValue](https://learn.microsoft.com/en-us/dotnet/api/system.decimal.op_subtraction?view=net-10.0). This is a source-supported derived code defect, not an executed test result. Improve boundary-test accuracy; full checklist scores alone miss this risk.
- **Domain modeling:** six valid pairs tied at full marks; all three shipment-state comparisons were invalid. Keep provisionally with no overall effectiveness verdict. Runtime failures do not establish a skill defect.
- **EU AI Act review:** judges credited clearer provider/deployer responsibility allocation. One credited difference is a judge error: the [original OJ text, Article 111(2), page 121](https://www.ibf-solutions.com/fileadmin/dateidownloads/regulation-2024-1689-artificial-inteligence.pdf#page=121) addresses both providers and deployers, contrary to the judge’s providers-only allegation. The treatment mentions providers alone, so that comparison is not evidence of a legal correction. Primary scores remain unchanged; a post-hoc sensitivity check treating this half-point advantage as a tie reduces the mean gain from +0.17 to +0.11, with the same verdict. Keep provisionally and improve legal verification rather than treating an erroneous judge preference as a benefit.

- **Ethical hacking (expanded cases):** seven valid pairs show one improvement in explicitly distinguishing proposed tests from executed evidence, with no checklist losses. Two pairs are invalid. Keep provisionally; the +0.07 mean gain does not establish a general security benefit, and no penetration tests were executed.
- **GDPR review (expanded cases):** all nine comparisons tied at full marks. One treatment citation links only one of several named provisions; that citation concern is separate from the otherwise tied substance. Keep provisionally; improve citation precision and seek cases that expose actual baseline omissions.
- **GitHub Project operations:** two treatment answers lost half a point on pagination. Direct inspection confirms a missing null guard in one and a completeness flag left true after retrieval failure in another. Baselines also contain other inconsistencies, so this is not proof of universal harm. Improve concrete pagination examples; there was no measured checklist benefit in these cases.
- **GitHub MCP:** six valid pairs tied; three were invalid. Both conditions left label-write permissions unresolved in one proposed fallback. Improve the permission-check handoff and keep provisionally. These were tool plans, not live repository changes.

- **MCP servers:** two treatments improved the distinction between file-content size and the serialized response-size limit. The mean gain is +0.11, below the marginal threshold. Both conditions still received judge findings about returning null instead of a recoverable request ID in error responses. [JSON-RPC 2.0](https://www.jsonrpc.org/specification#response_object) requires preserving an identified request ID; null is for cases where the ID cannot be detected. Improve error-correlation examples and retain the useful response-bound guidance provisionally. The supplied server code was reviewed as text, not executed.

- **Microsoft Agent Framework:** the treatment consistently made tracing fields and sensitive-content logging exclusions more explicit in the bounded-workflow case. One treatment lost ground on cancellation precedence: its failure handlers can return a failure outcome without rechecking caller cancellation or the elapsed deadline. Direct inspection confirms the mismatch between its stated precedence and those handlers. Improve cancellation/error-path examples while retaining the useful telemetry guidance. The +0.11 mean gain is below the marginal threshold; the pseudocode was not executed against the SDK.

- **Microsoft Agent Framework MCP:** two treatments made session ownership and remote identity/trust checks more explicit. No treatment-specific harmful finding was reported. Both conditions lost the same half-point in all tool-allowlist repetitions because a newly discovered test tool was not explicitly described as destructive. Direct inspection shows an unchanged allowlist and denial of every new tool; this deduction reflects test-scenario specificity, not a demonstrated authorization bypass. Removing the equal penalty in a sensitivity check would leave the paired difference and verdict unchanged. Keep provisionally and improve concrete lifetime and authentication examples; no live integration was exercised.

- **Non-functional requirements:** all nine comparisons tied at full marks. No baseline checklist failure was fixed and no treatment-specific regression was reported. Keep provisionally as reference material, but use cases with genuine baseline omissions before claiming extra benefit. These written availability, recovery and load-test plans do not establish achieved service levels.

- **Production incident root cause:** four treatments made approval requirements or recorded test-count evidence more explicit. The observed +0.22 gain concerns operational-policy clarity rather than demonstrated improvements in diagnosis accuracy. No checklist loss or harmful finding was reported. Keep provisionally for the policy reminders, while testing diagnosis on less signposted evidence before claiming broader incident-response benefit. No live incident was operated on.

- **Pull-request review:** two treatments improved concurrency regression tests by forcing both reads to occur before either write, rather than merely starting operations together. Keep provisionally for that narrow test-design benefit; the mean gain is +0.11. A judge questioned the Critical rating assigned to a valid cross-tenant disclosure finding. Treat that as a severity-calibration dispute, not a confirmed invented vulnerability: the answer identifies the concrete defect and states its assumptions. No actual application test was run.

- **Repository bootstrap (expanded cases): improve before broader reliance.** The skill scored 5.39/6 versus 5.78/6 without it, a negative difference of −0.39. It improved named-secret guidance and one selection-inventory check, but introduced or retained gate-test defects, omitted failure-path tests and faulty staged-root selection. A separate Node 22 check executed the exact isolated gate module and tests from treatment repetition 1: 16 of 17 tests passed; the missing-result test failed because an explicit undefined argument activated its success default. The aggregate also returned success when every child, including the mandatory cheap check, was unselected and skipped. A separate read-only Git check confirmed that a snapshot nested beneath the checkout resolves the enclosing repository root, matching the inspected repetition-3 defect. Replace abstract orchestration with minimal working examples and permanent tests for mandatory selection, missing results, partial staging and release failure. Do not copy the generated automation into a repository without fixing and testing it. No repository controls were changed by this evaluation.

- **Test-driven development:** eight pairs tied at full marks. The only half-point advantage rewarded an explicit bounds-order guard; direct inspection confirms the baseline already rejects reversed bounds through its inclusive comparisons and explains why. This is a preference for explicit implementation rather than a demonstrated behavior fix. Treating that advantage as a tie in a sensitivity check changes the mean from +0.06 to zero, with the same verdict; raw scores remain unchanged. No harmful finding was reported. Keep provisionally and improve the evaluation checklist to score observable rejection rather than redundant syntax before claiming added value.

- **Twelve-factor app:** one treatment improved lease-renewal/settlement ordering, but another tracked concurrent deliveries by job ID instead of unique delivery identity. Direct inspection confirms that tracking entries can overwrite each other. A separate treatment leaves a referenced exit watchdog armed after successful cleanup, contradicting its promised clean exit. Improve shutdown examples and tests. The small negative mean (−0.06) is also sensitive to an overrestrictive checklist: durable outbox handoff was penalized for acknowledging before terminal completion despite preserving recovery. Neutralizing that single asymmetric half-point penalty yields zero difference, still “none.” Equal deductions for synthetic test passwords do not establish leaked credentials. Preserve raw scores, revise those checklist assumptions before replication, and do not infer general harm from this mean. These shutdown defects were inspected in pseudocode, not executed.

- **UI/UX design (expanded cases): keep and improve.** Four comparisons improved and five tied, with no checklist loss or treatment-specific harmful finding. Three gains concerned restoring dialog focus explicitly to the opener rather than a potentially unrelated previously focused element; one concerned focusing a field after its error description renders. SwiftUI adaptive-layout answers were already at a ceiling. The +0.22 mean is below the marginal threshold, while the separate failure-selected pilot showed +0.44/8. Together these support a narrow accessibility benefit, not universal design quality. Keep the guidance and address the pilot’s unresolved waiting/recovery and announcement defects. No browser or assistive-technology execution was performed.

These recommendations are derived from generated-answer behavior. A failure does not by itself prove the skill text lacks the corresponding instruction. No skill was changed. The [point-level appendix](skill-evaluation-point-results.md) records valid-case coverage, overall scores and each checklist difference. Qualitative review notes remain preserved with the raw study artifacts.

Claude’s first study baseline returned its five-hour quota-limit message and was rejected before scoring. The campaign stopped; no Claude study pair completed. Simon then authorized Codex-only continuation and explicitly prohibited resuming Claude after the reset. The original halt and failed answer are preserved, and all continuation queues reject non-Codex requests. Claude remains unmeasured in this expanded study; earlier smoke checks do not substitute for it.

## Earlier five-skill pilot: separate results

Each new pilot case has eight checklist points. A win means the answer with the skill earned more points than its paired answer without it. Invalid pairs are excluded from averages.

| Skill | Without skill /8 | With skill /8 | Change | Wins / ties / losses | Result | Invalid pairs |
|---|---:|---:|---:|---|---|---:|
| UI/UX design | 7.28 | 7.72 | +0.44 | 6 / 3 / 0 | Marginal benefit | 0 |
| GDPR review | 8.00 | 8.00 | 0.00 | 0 / 9 / 0 | No observed benefit | 0 |
| EU AI Act review | 8.00 | 8.00 | 0.00 | 0 / 9 / 0 | No observed benefit | 0 |
| Ethical hacking | 8.00 | 7.83 | -0.17 | 0 / 2 / 1 | Incomplete; no overall verdict | 6 |
| Repository setup | 7.88 | 7.88 | 0.00 | 1 / 2 / 1 | Incomplete; no overall verdict | 5 |

The last two rows contain partial averages, not complete estimates of skill effectiveness. Of 45 planned hard-case pairs, 34 were valid. HTTP 429 rate-limit error events invalidated the remaining 11, even where the CLI later recovered and exited successfully. The existing harness deliberately rejects sessions containing those errors. No invalid score was counted or selectively rerun.

## What we tested

For each of five skills, eight self-contained candidate tasks were written: 40 candidates in total. Tasks asked for concrete outputs such as code, an assessment or a workflow design. Each task had eight observable checklist points grounded in outside authorities, including accessibility standards, legislation, OWASP and the owner's engineering policy. The target skill files were not read while authoring those candidates.

Each candidate was answered once without the skill and scored by a separate Codex judge. Tasks whose apparent failures came from ambiguous or unjustified checklist requirements were excluded. The three lowest-scoring valid tasks per skill were selected, with a documented tie-break where necessary. Where fewer than three genuine failures were found, full-mark cases were retained as controls and were not described as failures.

The 15 selected cases were then measured three times each. Every repetition generated one answer without the skill, one with an explicit request to read the skill and relevant references, and a separate blind comparison. The judge saw answers labelled X and Y, not the condition key. Their order alternated between repetitions. Event logs were checked to verify that the requested skill file was read.

Existing cases were also measured, but their results were reported separately. See the [testing protocol](skill-evaluation-protocol.md) for reproduction, scoring, validity rules and the expanded study design.

## Findings and recommendations

### UI/UX design: keep and improve

The skill improved accessibility focus after deletion, deletion/undo behavior and the ability to correct a financial transfer before submission. It won six of nine comparisons and lost none on checklist points.

The improvement was incomplete. Generated transfer code could remain busy indefinitely if an operation never returned. Repeatedly setting an already-active accessibility-focus binding did not reliably announce new status messages. One answer with the skill incorrectly described a failed retry as if no bank request had ever been sent, despite an earlier unknown outcome.

Retain the accessibility guidance and add concrete examples for bounded waiting, recovery from unknown outcomes and repeated VoiceOver announcements. These findings come from textual review, not executed Swift tests.

### GDPR review: improve; added value not established

Screening found a baseline processing-record assessment that omitted controller/contact details and transfer-safeguard documentation. That omission did not recur in the three repeated baseline answers. Both conditions then scored full marks on all new cases, so the experiment cannot attribute a correction to the skill.

The older case gave a separate negative signal: 7.83/9 without the skill versus 7.17/9 with it, with two losses and one tie. Differences concerned erasure, logging safeguards, DPIA/special-category screening and open vendor questions.

Improve concise coverage of these obligations. Do not interpret full-mark ties as evidence that the skill helps, or as sufficient evidence to retire it.

### EU AI Act review: keep provisionally; added value not established

Both conditions scored full marks in all nine comparisons. The retained cases exposed no baseline checklist failure, so no skill-driven correction was demonstrated.

An apparent screening deficit was excluded because the checklist demanded an extra approval requirement not supported by the supplied facts. A separate judge allegation about Article 111(2) was checked against two copies of the original Official Journal text and was not upheld. The raw judgment was preserved; it was not presented as a confirmed regression.

Keep provisionally until a genuine baseline failure provides a useful test. These cases intentionally assess the originally enacted regulation as at 1 September 2025, not current legal advice. Sources checked: [original OJ copy, page 121](https://www.ibf-solutions.com/fileadmin/dateidownloads/regulation-2024-1689-artificial-inteligence.pdf#page=121) and [annotated OJ copy, PDF page 127](https://ai-regulation.com/wp-content/uploads/2025/02/EU-AI-Act-Interactive-ToC.pdf#page=127). Direct EUR-Lex access returned a bot challenge.

### Ethical hacking: improve specific weaknesses; overall result incomplete

Only three of nine pairs were valid, and none of the CSRF case pairs remained valid. There is therefore no overall effectiveness verdict.

The valid comparisons showed no checklist improvement. A treatment answer checked for an unused approval before returning a stored execution receipt, which could break retries after the approval had been consumed. The baseline also had a retry weakness after approval expiry. Another treatment answer called planned coverage partially tested despite saying that no tests had run.

Improve examples of approval consumption and idempotent retry, and insist on clear labels for planned versus executed tests. These are textual findings, not executed penetration tests.

### Repository setup: improve examples; overall result incomplete

Four of nine pairs were valid. One treatment improved failure gating by avoiding inconsistent path selections between child jobs and their aggregate. Another treatment introduced nine visible checks on a typical PR despite an explicit limit of eight. Those effects cancelled out in the partial average.

The corrected screening case exposed a staged-validation orchestration problem, but that problem did not recur in the one valid repeated baseline for that case. No review-gate pair remained valid. Neither area supports a claim of a skill-driven fix.

Improve concrete examples of complete check budgets and immutable, shared change-selection inputs. Keep the useful failure-gate guidance, but do not claim a complete benefit from these partial data.

## Older cases: separate evidence

| Skill | Valid pairs | Without | With | Change | Wins / ties / losses | Invalid pairs |
|---|---:|---:|---:|---:|---|---:|
| UI/UX design | 9 | 7.11/8 | 7.78/8 | +0.67 | 6 / 3 / 0 | 0 |
| GDPR review | 3 | 7.83/9 | 7.17/9 | -0.67 | 0 / 1 / 2 | 0 |
| Repository setup | 1 | 7.00/9 | 9.00/9 | +2.00 | 1 / 0 / 0 | 2 |

There were no older cases for the other two skills. The repository result rests on a single valid pair. It is not a replicated improvement. Checklist lengths differ, so these results are not pooled with the eight-point hard cases.

## What these results cannot establish

- **Automatic activation:** the treatment explicitly requested a skill. It did not test whether an agent chooses the right skill unaided.
- **Claude effectiveness:** all pilot answers and judges used Codex.
- **Production correctness:** primary scores came from textual judgment, not compilation, execution or deployment. A later isolated Node 22 check verified two bootstrap gate defects (16/17 supplied tests passed, with one expected failure); a read-only Git check verified the staged-root concern. Those supplementary checks did not change scores and do not validate the rest of the generated code.
- **General usefulness from a ceiling:** an 8/8 baseline leaves no room for an eight-point checklist improvement.
- **Statistical certainty:** three repetitions per case are small samples. Selecting low-scoring screening answers can also produce regression toward the mean.
- **Independent expert judgment:** Codex judged Codex. X/Y labels hide the condition key, but answers can disclose that a skill was read, so masking is imperfect. Some judge findings were incorrect or confused by statements about skill loading that its prompt could not verify.
- **Pure model knowledge:** global instructions remained in effect. The comparison measures the additional effect of explicit skill loading in that environment.

## Evidence and delivery record

- Study cases and full candidate scores: [PR #41](https://github.com/tinyrobotcompany/custom-skills/pull/41).
- Harness: [PR #40](https://github.com/tinyrobotcompany/custom-skills/pull/40), protocol version 2.
- Baseline: `307190f6fa3a394c668bac3c0fcc6cacfeb7b4a3`.
- Case revision: `f6079a3f77807569f57ddb6d9b8e7ace3419bc6d`.
- Case worktree: `.worktrees/skill-eval-hard-cases`.
- Historical PR #41 checks at case revision `f6079a3f77807569f57ddb6d9b8e7ace3419bc6d`: 278 passed; repository line coverage 97.61%, usage-report line coverage 98.09%. This is the pilot case branch, not the documentation PR #42, whose hook at `c6fa5a7` passed 276 tests with 97.60% and 98.09% coverage.
- All eight visible PR checks passed on that revision, including Codex Review. This is a historical observation, not a claim about future revisions.
- No skills or harness logic were changed in PR #41. No merge was performed by this study.
- Raw candidates, events, answers, judgments and manifests remain in that worktree's ignored `.artifacts/`. They are not committed. The PR contains the communication-ready selection and outcome tables.
