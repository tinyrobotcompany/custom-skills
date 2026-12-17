---
name: agile-delivery
description: "Deliver features and fixes in small working iterations with frequent user testing. Use when scoping or implementing product changes, continuing after feedback, handing over a testable increment, or interrupting a stalled implementation loop."
metadata:
  category: engineering-practice
  subdomain: delivery-quality
  owner: custom
---

# Agile Delivery

Finish one small learning cycle before expanding into the next. Automated tests establish implementation correctness; user testing establishes whether the result serves the intended task. Report both separately.

## Choose the next slice

Use the user's request, existing acceptance criteria and latest feedback. Before implementation, state briefly:

- **Outcome:** one task the user will be able to complete.
- **Learning question:** the uncertainty trying it will resolve.
- **Boundary:** what this iteration includes and what remains pending.
- **Checkpoint:** the artifact the user will try, how to access it, and when implementation stops for feedback.

Use existing agreement; do not ask for approval again for an already authorized slice. If the request is broad, choose the smallest coherent slice consistent with it and make that boundary visible. Ask only where a missing product decision prevents choosing it safely. Preserve the overall objective and keep remaining work visible.

Prefer an end-to-end task over completing an entire technical layer. A small bug fix may already be one slice. For internal tooling, an operator running a realistic command is user testing. For a skill, an agent handling a realistic request and the owner assessing its response is user testing. Do not invent screens for work that has none.

Do not set a universal iteration duration. Choose a checkpoint that can be reached within the current working session where feasible. If that is unrealistic, explain the prerequisite and agree on an earlier demonstrable milestone. A labelled prototype can answer a design question; it is not evidence that an unimplemented integration works.

## Implement within the boundary

Keep the accepted stack, architecture, TDD, security, coverage, review and delivery controls. Reduce scope to shorten feedback time; never weaken a gate. State behaviours, run the failing tests, and implement the minimum complete flow. Reuse existing infrastructure instead of adding speculative abstractions or future features.

Keep one short iteration record in the existing task, issue or handoff: outcome, scope, checkpoint, validation, user feedback and next decision. Use existing planning tools when applicable; do not introduce a second backlog, mandatory sprints, velocity tracking or ceremony documents.

When new work appears, classify it: necessary for this slice's acceptance criteria, a blocker needing a decision, or pending work for a later slice. Complete necessary fixes and validation; do not silently expand the feature.

## Stop unproductive loops

After two unsuccessful attempts at the same obstacle without new evidence, stop speculative edits. State the observed failure, attempts, evidence, remaining hypothesis and smallest diagnostic or owner decision needed. Continue only independent authorized work or a targeted diagnostic that can produce new evidence. If it does not, return the blocker rather than starting another rewrite.

Also checkpoint when scope grows beyond the stated boundary, product intent is uncertain, or the expected handoff cannot be reached. Do not repeatedly rerun unchanged tests, paid reviews or workflows hoping for a different result. Existing stricter stop rules still apply. Report blocked work as blocked, never as ready for testing.

## Hand over a usable increment

Give a concise handoff containing:

1. What the user can now do, with the exact revision/build and runnable artifact or preview location.
2. Prerequisites and a few concrete testing steps, expected results, and a relevant failure or recovery case.
3. What automated checks actually ran, what you exercised yourself, and what remains unverified or simulated.
4. One or two specific questions about usefulness or friction, tied to the learning question.
5. Known limits and the decision needed before the next slice.

Verify access or launch instructions where possible. If you cannot, say so and give the concrete missing prerequisite. Do not substitute screenshots, a diff or green CI for an interactive flow when the user needs to exercise behaviour. Do not invent a URL or claim a build was delivered when it was only planned.

Testing does not authorize merges, deployments, hardware actions, external messages or manual pipeline runs. Prepare a local preview or another already authorized route where possible. If testing requires a separately approved delivery action, prepare the reviewable result, explain that dependency and request the required permission.

## Learn before expanding

At the agreed checkpoint, report **ready for user testing — feedback pending**, not user accepted. Complete required validation and fixes for the current slice, then wait for user feedback before implementing the next product slice. Silence, automated checks, agent self-testing and a pre-existing backlog do not constitute user acceptance. If the owner explicitly changes the checkpoint or authorizes a different sequence, record that decision and follow it without inventing feedback.

When feedback arrives, record what the user tried and observed. Turn it into the next small acceptance criteria: keep, adjust, discard or investigate. Preserve regression coverage. If feedback changes the original plan, update the existing scope record before continuing; do not carry on with the old backlog by inertia.

User testing can expose a problem while engineering checks pass. Conversely, positive feedback does not excuse a failing gate. Distinguish engineering completion, feedback pending and user acceptance in the final report.

## Basis and limits

The [Agile Manifesto principles](https://agilemanifesto.org/principles.html) support early delivery, collaboration, simplicity, technical excellence and adaptation. The explicit feedback checkpoint and two-attempt stop above are this skill's operating rules, not prescribed Scrum events or quotations from the manifesto. This skill supplies delivery cadence; repository instructions continue to govern implementation and release permissions.
