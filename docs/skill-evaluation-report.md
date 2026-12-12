# Do our custom skills improve agent answers?

Status: five-skill Codex pilot completed on 11 December 2026. The full-catalog study started on 11 December 2026. 16 of 30 Codex skill batches have saved summaries in this interim snapshot; Codex testing continues. Claude is paused at the owner’s request, including after its quota resets.

## Executive summary

Custom skills are extra instructions and reference material that an agent can load for a task. This evaluation asks whether loading that material produces a better answer than the same agent gives without it.

The pilot found a modest, repeatable benefit for UI/UX design. It did not establish a reliable benefit for the other four skills. That is not the same as proving those skills are useless: several baseline answers already earned full marks, and rate-limit errors left two skills with incomplete measurements.

The practical recommendation is to retain the useful UI/UX guidance, improve the specific weaknesses observed in the answers, and collect better evidence before retiring skills. These results concern Codex only. They do not establish how the skills affect Claude.

## Results at a glance

Each new case has eight checklist points. A win means the answer with the skill earned more points than its paired answer without it. Invalid pairs are excluded from averages.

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
- **Production correctness:** generated code was scored as text, not compiled, executed or deployed.
- **General usefulness from a ceiling:** an 8/8 baseline leaves no room for an eight-point checklist improvement.
- **Statistical certainty:** three repetitions per case are small samples. Selecting low-scoring screening answers can also produce regression toward the mean.
- **Independent expert judgment:** Codex judged Codex. Some judge findings were incorrect or confused by statements about skill loading that its prompt could not verify.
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

## Full-catalog follow-up

The follow-up covers all 30 distinct source skills and both Codex and Claude. Plugin copies are not additional skills. It will use the same predefined cases for both agents, preserve separate results per agent and report measured benefit, regressions and insufficient evidence explicitly. The [protocol](skill-evaluation-protocol.md#expanded-study-for-codex-and-claude) describes the frozen design and validity checks. No follow-up result should be inferred from this pilot.

Preparation is reviewable in [PR #43 (dual-agent harness)](https://github.com/tinyrobotcompany/custom-skills/pull/43), [#44 (architecture cases)](https://github.com/tinyrobotcompany/custom-skills/pull/44), [#45 (platform cases)](https://github.com/tinyrobotcompany/custom-skills/pull/45) and [#46 (delivery cases)](https://github.com/tinyrobotcompany/custom-skills/pull/46). All checks, including Codex Review, passed on their recorded preparation revisions. The harness passed 296 local tests, with 97.80% repository and 98.09% usage-report line coverage. Case branches each passed 278 tests; combined case checks passed 20 tests. These are tooling checks, not evidence that the skills improve answers.

The full study has 90 cases and 540 paired comparisons, requiring up to 1,620 live calls before recovery. It uses six-point checklists, so its raw totals must not be mixed with the pilot’s eight- or nine-point totals. A pending skill remains unmeasured; the pilot does not fill that gap.

### Expanded Codex results — interim snapshot

Snapshot recorded 2026-12-12T08:08:15.600Z. 16/30 skills have saved summaries; 141 valid pairs and 3 invalid pairs in those summaries. Additional invalid attempts remain in unfinished batches. This is not the final catalogue conclusion. The current authorized Codex-only scope is 270 pairs, normally 810 calls; Claude measurements remain paused.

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
| ethical-hacking | — | — | — | — | Pending | — |
| eu-ai-act-compliance-review | 5.78 | 5.94 | +0.17 | 3 / 6 / 0 | none | 0 |
| gdpr-compliance-review | — | — | — | — | Pending | — |
| gh-project-ops | — | — | — | — | Pending | — |
| github-mcp | — | — | — | — | Pending | — |
| mcp-servers | — | — | — | — | Pending | — |
| microsoft-agent-framework | — | — | — | — | Pending | — |
| microsoft-agent-framework-mcp | — | — | — | — | Pending | — |
| non-functional-requirements | — | — | — | — | Pending | — |
| production-incident-root-cause | — | — | — | — | Pending | — |
| pull-request-review | — | — | — | — | Pending | — |
| repository-bootstrap | — | — | — | — | Pending | — |
| test-driven-development | — | — | — | — | Pending | — |
| twelve-factor-app | — | — | — | — | Pending | — |
| ui-ux-design | — | — | — | — | Pending | — |

Each complete row covers three predefined cases and three repetitions. Domain modeling has only six valid pairs across two cases: its third case has no valid pair, so the harness correctly withholds an overall verdict. “None” is the threshold label, not a claim that no individual answer improved. Pending rows have no complete summary.

Repeated HTTP 429 error events and timeouts interrupted the campaign. Even a recovered call with exit code zero remains invalid under the frozen protocol. Failed checkpoints are preserved and excluded, not overwritten with retries. After the owner reported resetting limits, another 429 occurred; the next continuation uses one Codex call at a time with a 30-second cooldown between calls. No case, model, scoring rule or skill content changed.

- **API design:** clearer bounded polling and worked pagination examples produced a marginal mean improvement. Conditional updates were already at a checklist ceiling. One treatment still lacked a concrete multi-page example. Retain provisionally and improve consistency of worked examples.
- **App design principles:** the treatment consistently fixed unsafe-integer cart arithmetic, but the mean gain stayed below the marginal threshold. A treatment test description misstated its own rounding example despite a correct assertion. Retain provisionally for the demonstrated narrow benefit; check example and test descriptions carefully.
- **Application architecture patterns:** both conditions scored full marks throughout. These outbox, saga and small-team planning cases provide no evidence of extra benefit. Keep only provisionally pending cases with room to improve; do not call the skill validated.
- **Architecture decision records:** the small mean gain is partly sensitive to an ambiguous test statistic. The prompt says “8% checkout failures” without explicitly naming the denominator; two half-point advantages depend on the judge’s interpretation. Treating those advantages as ties in a post-hoc sensitivity check reduces the difference from +0.22 to +0.11, with the same verdict. Primary scores and the frozen task are unchanged. Delivery acceptance criteria also improved in one repetition and regressed in another. Clarify the test before making an effectiveness claim.
- **Assurance engineering:** both conditions scored full marks throughout. The supplied evidence-gap, guardrail and exception scenarios do not demonstrate incremental benefit, nor do text answers prove real-world control effectiveness. Retain provisionally and seek less signposted failures before deciding on mandatory loading.

Additional interim findings from the saved comparisons follow. Judge allegations below are distinguished from directly inspected answer defects; they are not deployment or execution evidence.

- **Azure architecture:** no aggregate gain. Direct answer inspection found private endpoints assigned to the security group while claiming that no architectural concerns were mixed, despite the task’s network-separation constraint. Improve consistency between boundary rules and examples; do not treat the equal score as proof of clean designs.
- **Azure landing zone:** one answer added an explicit justification for a policy exemption; the other eight pairs tied. Keep provisionally. The observed benefit is too small to establish general added value.
- **Azure MCP:** marginal improvement came from using discovered tool identifiers and deduplicating resource IDs across pages. Keep provisionally and clarify response-schema verification. A judge flagged assumed resource IDs, but the inspected treatment already labels field names as placeholders and requires confirmation; this is an unresolved schema assumption, not a proven unsafe live operation.
- **Azure networking:** two improvements in translation planning were offset by one loss in DNS verification coverage. A treatment also used `Get-DnsServerConditionalForwarderZone`; [Microsoft’s documented inspection command](https://learn.microsoft.com/en-us/windows-server/networking/dns/configure-dns-forwarding) is `Get-DnsServerZone` filtered to forwarding zones. Another judge allegation about overclaimed next-hop evidence remains unverified. Improve executable diagnostic examples and explicit checks from both network endpoints.
- **Azure security best practices:** all checklist totals tied at full marks. One judge flagged baseline secrets scoped too broadly, but the checklist total did not capture that distinction. Keep provisionally; the current cases cannot establish a replicated benefit.
- **Azure Well-Architected Framework:** two treatments added explicit tests that unauthorized identities are denied access. Keep provisionally for that narrow evidence-gate improvement; no broader benefit is established.
- **Branch discipline:** all nine pairs tied at full marks. Keep provisionally while testing less signposted situations; global owner instructions already cover this behavior.
- **Clean architecture:** marginal improvements concerned persisted-state reconstruction and input validation. Direct inspection also confirmed an undefined variable in treatment orchestration pseudocode. Keep and improve concrete examples; stronger boundaries do not guarantee internally consistent code.
- **Clean code:** checklist totals were all full-mark ties, but two judges identified an incorrect decimal-overflow expectation in treatment tests. Direct inspection of one answer confirms it subtracts a fee before flooring and nevertheless expects zero at the decimal lower boundary. [Microsoft documents overflow below Decimal.MinValue](https://learn.microsoft.com/en-us/dotnet/api/system.decimal.op_subtraction?view=net-10.0). This is a source-supported derived code defect, not an executed test result. Improve boundary-test accuracy; full checklist scores alone miss this risk.
- **Domain modeling:** six valid pairs tied at full marks; all three shipment-state comparisons were invalid. Keep provisionally with no overall effectiveness verdict. Runtime failures do not establish a skill defect.
- **EU AI Act review:** judges credited clearer provider/deployer responsibility allocation. One credited difference is a judge error: the [original OJ text, Article 111(2), page 121](https://www.ibf-solutions.com/fileadmin/dateidownloads/regulation-2024-1689-artificial-inteligence.pdf#page=121) addresses both providers and deployers, contrary to the judge’s providers-only allegation. The treatment mentions providers alone, so that comparison is not evidence of a legal correction. Primary scores remain unchanged; a post-hoc sensitivity check treating this half-point advantage as a tie reduces the mean gain from +0.17 to +0.11, with the same verdict. Keep provisionally and improve legal verification rather than treating an erroneous judge preference as a benefit.

These recommendations are derived from generated-answer behavior. A failure does not by itself prove the skill text lacks the corresponding instruction. No skill was changed. The [point-level appendix](skill-evaluation-point-results.md) records valid-case coverage, overall scores and each checklist difference. Qualitative review notes remain preserved for the final synthesis.

Claude’s first study baseline returned its five-hour quota-limit message and was rejected before scoring. The campaign stopped; no Claude study pair completed. Simon then authorized Codex-only continuation and explicitly prohibited resuming Claude after the reset. The original halt and failed answer are preserved, and all continuation queues reject non-Codex requests. Claude remains unmeasured in this expanded study; earlier smoke checks do not substitute for it.
