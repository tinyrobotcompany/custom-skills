# Catalog evaluation cases

The study uses three predefined cases per enrolled skill, with six observable checklist points per case. Tasks are written before viewing study answers; these are not selected baseline failures.

Authorities may be public technical/legal standards **or the owner's global AGENTS.md policy**, as explicitly allowed by the study request. The latter is stored in this repository and cited at a pinned revision: it is independent of the evaluated skill's wording, but is not an external organization’s standard. Policy-based scores measure adherence to the stated owner requirements, not universal best practice. The agent's existing global policy can produce a high baseline; a tie does not prove a skill useless.

Tests validate shape, limits, exact enrolment and manifest/file consistency. They cannot establish that a citation substantively supports a point; that requires content review. No checklist may reward only a skill's own wording. coveredBySkill=false means unassessed metadata here, not a finding that the skill lacks coverage; the judge does not receive it.

The same frozen cases are used for Codex and Claude. Required implementation skills were read while building the harness, so case authoring is not fully blinded. Live measurements remain outside hooks and CI.

For the `plan-prd` and `plan-stack` study cases, `coveredBySkill: false` means unassessed, including
points explicitly taught in the stack review guidance. Each judge receives all six points
without this flag. The planning enrolment test checks the case names and the actual judge prompt.
