# Skill audit rubric (built 2026-12-10 from official docs)

Sources:
- [BP] https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices
- [OV] https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview
- [CC] https://code.claude.com/docs/en/skills
- [AS] https://agentskills.io/specification (open Agent Skills standard, used by Codex)
- [CX] https://learn.chatgpt.com/docs/build-skills (Codex "Build skills"; redirect target of developers.openai.com/codex/skills; only partly verbatim, treat exact numbers as lower confidence)

Score each rule pass / partial / fail / n.a., with file:line evidence.

## R1 Frontmatter
- R1.1 name: ≤64 chars, lowercase a-z 0-9 hyphens, matches folder, no "anthropic"/"claude" [BP, OV, AS].
- R1.2 description: non-empty, ≤1,024 chars, no XML tags [BP, OV, AS].
- R1.3 description says WHAT the skill does AND WHEN to use it, with the natural trigger words a user would type; key use case first (listing truncation) [BP, OV, CC, CX].
- R1.4 description in third person ("Reviews…", "Designs…"), not imperative/second person ("Design…", "Use this…") [BP]. Note: low severity unless it hurts triggering.
- R1.5 description states scope boundaries: when NOT to trigger / which neighbouring skill to use instead [CX]. Matters when skills overlap.
- R1.6 Codex: `agents/openai.yaml` is optional; if present, interface fields are coherent with SKILL.md; consider `policy.allow_implicit_invocation` [CX].

## R2 Conciseness and added value (the core question)
- R2.1 "Claude is already very smart. Only add context Claude doesn't already have." Every paragraph must justify its token cost [BP]. Flag generic textbook content a frontier model already knows (definitions, lists of well-known principles, "be clear and readable").
- R2.2 The skill's value lies in what is SPECIFIC: Simon's conventions, decisions, exact commands, gates, thresholds, failure modes seen in practice, organisation-specific defaults (stack, region, tooling) [BP: "identify gaps", "reusable pattern"].
- R2.3 State what to do rather than narrating how or why [CC].
- R2.4 SKILL.md body < 500 lines; Level 2 < 5k tokens [BP, OV, CC, AS].
- R2.5 No duplication of content already loaded elsewhere (global AGENTS.md/CLAUDE.md, another skill, shared files such as references/cross-skill-standards.md) unless the duplication is deliberate and small.

## R3 Structure and progressive disclosure
- R3.1 SKILL.md is an overview/TOC pointing to reference files, saying what each contains and WHEN to load it [BP, CC].
- R3.2 References one level deep from SKILL.md [BP, AS].
- R3.3 Reference files > 100 lines start with a table of contents [BP].
- R3.4 Descriptive file names, organised by domain [BP].
- R3.5 Forward-slash paths only [BP].

## R4 Instruction quality
- R4.1 Degrees of freedom match fragility: exact commands for fragile/critical sequences, heuristics for judgement work [BP].
- R4.2 Complex tasks have clear sequential steps, ideally a copyable checklist [BP].
- R4.3 Quality-critical tasks have a feedback loop: validate → fix → repeat; "only proceed when validation passes" [BP].
- R4.4 Concrete examples / input-output pairs or templates where output format matters [BP, AS].
- R4.5 One default, not a menu of options; escape hatch only where needed [BP].
- R4.6 Consistent terminology [BP].
- R4.7 No time-sensitive statements that will rot (dates, "currently", version claims) unless in an "old patterns" section or with a verify-at-source instruction [BP].
- R4.8 MCP tools referenced by fully qualified name (Server:tool) [BP].
- R4.9 Instructions written as standing instructions (content stays in context across turns) [CC].

## R5 Scripts (only if the skill has scripts or should have one)
- R5.1 Deterministic, repeated operations are scripts rather than prose [BP]; Codex: prefer instructions unless deterministic behaviour/external tooling is needed [CX].
- R5.2 Scripts handle errors, document dependencies, no magic constants, execution intent explicit [BP, AS].

## R6 Evaluation and testing
- R6.1 At least three evaluations exist; baseline measured without the skill [BP].
- R6.2 Tested on the models it is used with [BP]; trigger behaviour tested against prompts [CX].
- R6.3 Tested with real usage scenarios [BP].

## R7 Safety
- R7.1 No instructions that fetch and obey external content without treating it as untrusted [OV].
- R7.2 Side-effect workflows (deploy, merge, write) carry explicit guards; consider disable-model-invocation for pure side-effect skills [CC].

## Repository context (facts measured 2026-12-10 on main 0a75fae)
- 30 skills. All names match folders; all descriptions 149–564 chars; all SKILL.md bodies 35–118 lines; every reference file is linked from SKILL.md; no reference links to another .md.
- 24 skills share an identical references/cross-skill-standards.md (same MD5).
- 6 skills have no agents/openai.yaml: azure-security-best-practices, azure-well-architected-framework, ethical-hacking, eu-ai-act-compliance-review, gdpr-compliance-review, gh-project-ops. (Optional per [CX].)
- No skill has an evals folder or recorded baseline.
- Global instructions (~/.codex/AGENTS.md, imported into Claude) already contain the engineering rules and the skill routing table, so a skill's real value is measured against "model + global instructions", not the bare model.
