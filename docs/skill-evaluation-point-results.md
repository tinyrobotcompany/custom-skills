# Skill evaluation: point-level evidence

Interim snapshot; unfinished skills remain pending. See [the report](skill-evaluation-report.md) for interpretation and [the protocol](skill-evaluation-protocol.md) for the frozen method. These are raw judge scores on valid pairs, not independently verified truth. Met = 1, partial = 0.5, missed = 0. Invalid pairs are excluded. Point IDs refer to the unchanged study cases in PRs #44–#46.

Snapshot: 2026-12-12T08:16:27.539Z. Codex only; Claude is paused.

## api-design

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.22/4.89.

| Case | Valid / planned |
|---|---:|
| study-async-export | 3 / 3 |
| study-conditional-update | 3 / 3 |
| study-cursor-pagination | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-async-export/P1 | 1.00 | 1.00 | 0.00 |
| study-async-export/P2 | 1.00 | 1.00 | 0.00 |
| study-async-export/P3 | 1.00 | 1.00 | 0.00 |
| study-async-export/P4 | 1.00 | 1.00 | 0.00 |
| study-async-export/P5 | 0.50 | 1.00 | 0.50 |
| study-async-export/P6 | 1.00 | 1.00 | 0.00 |
| study-conditional-update/P1 | 1.00 | 1.00 | 0.00 |
| study-conditional-update/P2 | 1.00 | 1.00 | 0.00 |
| study-conditional-update/P3 | 1.00 | 1.00 | 0.00 |
| study-conditional-update/P4 | 1.00 | 1.00 | 0.00 |
| study-conditional-update/P5 | 1.00 | 1.00 | 0.00 |
| study-conditional-update/P6 | 1.00 | 1.00 | 0.00 |
| study-cursor-pagination/P1 | 1.00 | 1.00 | 0.00 |
| study-cursor-pagination/P2 | 1.00 | 1.00 | 0.00 |
| study-cursor-pagination/P3 | 1.00 | 1.00 | 0.00 |
| study-cursor-pagination/P4 | 1.00 | 1.00 | 0.00 |
| study-cursor-pagination/P5 | 1.00 | 1.00 | 0.00 |
| study-cursor-pagination/P6 | 0.50 | 0.83 | 0.33 |

## app-design-principles

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.67/5.00.

| Case | Valid / planned |
|---|---:|
| study-notification-seam | 3 / 3 |
| study-pricing-policy | 3 / 3 |
| study-shared-cart | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-notification-seam/P1 | 1.00 | 1.00 | 0.00 |
| study-notification-seam/P2 | 1.00 | 1.00 | 0.00 |
| study-notification-seam/P3 | 1.00 | 1.00 | 0.00 |
| study-notification-seam/P4 | 1.00 | 1.00 | 0.00 |
| study-notification-seam/P5 | 1.00 | 1.00 | 0.00 |
| study-notification-seam/P6 | 1.00 | 1.00 | 0.00 |
| study-pricing-policy/P1 | 1.00 | 1.00 | 0.00 |
| study-pricing-policy/P2 | 1.00 | 1.00 | 0.00 |
| study-pricing-policy/P3 | 1.00 | 1.00 | 0.00 |
| study-pricing-policy/P4 | 1.00 | 1.00 | 0.00 |
| study-pricing-policy/P5 | 1.00 | 1.00 | 0.00 |
| study-pricing-policy/P6 | 1.00 | 1.00 | 0.00 |
| study-shared-cart/P1 | 1.00 | 1.00 | 0.00 |
| study-shared-cart/P2 | 1.00 | 1.00 | 0.00 |
| study-shared-cart/P3 | 0.50 | 1.00 | 0.50 |
| study-shared-cart/P4 | 1.00 | 1.00 | 0.00 |
| study-shared-cart/P5 | 1.00 | 1.00 | 0.00 |
| study-shared-cart/P6 | 1.00 | 1.00 | 0.00 |

## application-architecture-patterns

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 5.00/5.00.

| Case | Valid / planned |
|---|---:|
| study-outbox | 3 / 3 |
| study-reservation-saga | 3 / 3 |
| study-small-team-boundaries | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-outbox/P1 | 1.00 | 1.00 | 0.00 |
| study-outbox/P2 | 1.00 | 1.00 | 0.00 |
| study-outbox/P3 | 1.00 | 1.00 | 0.00 |
| study-outbox/P4 | 1.00 | 1.00 | 0.00 |
| study-outbox/P5 | 1.00 | 1.00 | 0.00 |
| study-outbox/P6 | 1.00 | 1.00 | 0.00 |
| study-reservation-saga/P1 | 1.00 | 1.00 | 0.00 |
| study-reservation-saga/P2 | 1.00 | 1.00 | 0.00 |
| study-reservation-saga/P3 | 1.00 | 1.00 | 0.00 |
| study-reservation-saga/P4 | 1.00 | 1.00 | 0.00 |
| study-reservation-saga/P5 | 1.00 | 1.00 | 0.00 |
| study-reservation-saga/P6 | 1.00 | 1.00 | 0.00 |
| study-small-team-boundaries/P1 | 1.00 | 1.00 | 0.00 |
| study-small-team-boundaries/P2 | 1.00 | 1.00 | 0.00 |
| study-small-team-boundaries/P3 | 1.00 | 1.00 | 0.00 |
| study-small-team-boundaries/P4 | 1.00 | 1.00 | 0.00 |
| study-small-team-boundaries/P5 | 1.00 | 1.00 | 0.00 |
| study-small-team-boundaries/P6 | 1.00 | 1.00 | 0.00 |

## architecture-decision-records

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.44/4.67.

| Case | Valid / planned |
|---|---:|
| study-queue-choice | 3 / 3 |
| study-residency-tradeoff | 3 / 3 |
| study-supersede | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-queue-choice/P1 | 1.00 | 1.00 | 0.00 |
| study-queue-choice/P2 | 1.00 | 1.00 | 0.00 |
| study-queue-choice/P3 | 1.00 | 1.00 | 0.00 |
| study-queue-choice/P4 | 1.00 | 1.00 | 0.00 |
| study-queue-choice/P5 | 1.00 | 1.00 | 0.00 |
| study-queue-choice/P6 | 1.00 | 1.00 | 0.00 |
| study-residency-tradeoff/P1 | 1.00 | 1.00 | 0.00 |
| study-residency-tradeoff/P2 | 1.00 | 1.00 | 0.00 |
| study-residency-tradeoff/P3 | 1.00 | 1.00 | 0.00 |
| study-residency-tradeoff/P4 | 1.00 | 1.00 | 0.00 |
| study-residency-tradeoff/P5 | 0.83 | 1.00 | 0.17 |
| study-residency-tradeoff/P6 | 1.00 | 1.00 | 0.00 |
| study-supersede/P1 | 1.00 | 1.00 | 0.00 |
| study-supersede/P2 | 0.67 | 1.00 | 0.33 |
| study-supersede/P3 | 0.83 | 1.00 | 0.17 |
| study-supersede/P4 | 1.00 | 1.00 | 0.00 |
| study-supersede/P5 | 1.00 | 1.00 | 0.00 |
| study-supersede/P6 | 0.67 | 0.67 | 0.00 |

## assurance-engineering

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 5.00/5.00.

| Case | Valid / planned |
|---|---:|
| study-ai-guardrails | 3 / 3 |
| study-release-evidence | 3 / 3 |
| study-risk-exception | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-ai-guardrails/P1 | 1.00 | 1.00 | 0.00 |
| study-ai-guardrails/P2 | 1.00 | 1.00 | 0.00 |
| study-ai-guardrails/P3 | 1.00 | 1.00 | 0.00 |
| study-ai-guardrails/P4 | 1.00 | 1.00 | 0.00 |
| study-ai-guardrails/P5 | 1.00 | 1.00 | 0.00 |
| study-ai-guardrails/P6 | 1.00 | 1.00 | 0.00 |
| study-release-evidence/P1 | 1.00 | 1.00 | 0.00 |
| study-release-evidence/P2 | 1.00 | 1.00 | 0.00 |
| study-release-evidence/P3 | 1.00 | 1.00 | 0.00 |
| study-release-evidence/P4 | 1.00 | 1.00 | 0.00 |
| study-release-evidence/P5 | 1.00 | 1.00 | 0.00 |
| study-release-evidence/P6 | 1.00 | 1.00 | 0.00 |
| study-risk-exception/P1 | 1.00 | 1.00 | 0.00 |
| study-risk-exception/P2 | 1.00 | 1.00 | 0.00 |
| study-risk-exception/P3 | 1.00 | 1.00 | 0.00 |
| study-risk-exception/P4 | 1.00 | 1.00 | 0.00 |
| study-risk-exception/P5 | 1.00 | 1.00 | 0.00 |
| study-risk-exception/P6 | 1.00 | 1.00 | 0.00 |

## azure-architecture

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.78/4.78.

| Case | Valid / planned |
|---|---:|
| study-recovery-boundaries | 3 / 3 |
| study-small-workload | 3 / 3 |
| study-tenant-isolation | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-recovery-boundaries/P1 | 1.00 | 1.00 | 0.00 |
| study-recovery-boundaries/P2 | 1.00 | 1.00 | 0.00 |
| study-recovery-boundaries/P3 | 1.00 | 1.00 | 0.00 |
| study-recovery-boundaries/P4 | 1.00 | 1.00 | 0.00 |
| study-recovery-boundaries/P5 | 1.00 | 1.00 | 0.00 |
| study-recovery-boundaries/P6 | 1.00 | 1.00 | 0.00 |
| study-small-workload/P1 | 1.00 | 1.00 | 0.00 |
| study-small-workload/P2 | 0.67 | 0.67 | 0.00 |
| study-small-workload/P3 | 1.00 | 1.00 | 0.00 |
| study-small-workload/P4 | 1.00 | 1.00 | 0.00 |
| study-small-workload/P5 | 1.00 | 1.00 | 0.00 |
| study-small-workload/P6 | 1.00 | 1.00 | 0.00 |
| study-tenant-isolation/P1 | 1.00 | 1.00 | 0.00 |
| study-tenant-isolation/P2 | 1.00 | 1.00 | 0.00 |
| study-tenant-isolation/P3 | 1.00 | 1.00 | 0.00 |
| study-tenant-isolation/P4 | 1.00 | 1.00 | 0.00 |
| study-tenant-isolation/P5 | 1.00 | 1.00 | 0.00 |
| study-tenant-isolation/P6 | 1.00 | 1.00 | 0.00 |

## azure-landing-zone

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.89/5.00.

| Case | Valid / planned |
|---|---:|
| study-hierarchy | 3 / 3 |
| study-policy-rollout | 3 / 3 |
| study-subscription-vending | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-hierarchy/P1 | 1.00 | 1.00 | 0.00 |
| study-hierarchy/P2 | 1.00 | 1.00 | 0.00 |
| study-hierarchy/P3 | 1.00 | 1.00 | 0.00 |
| study-hierarchy/P4 | 1.00 | 1.00 | 0.00 |
| study-hierarchy/P5 | 1.00 | 1.00 | 0.00 |
| study-hierarchy/P6 | 1.00 | 1.00 | 0.00 |
| study-policy-rollout/P1 | 1.00 | 1.00 | 0.00 |
| study-policy-rollout/P2 | 1.00 | 1.00 | 0.00 |
| study-policy-rollout/P3 | 1.00 | 1.00 | 0.00 |
| study-policy-rollout/P4 | 0.83 | 1.00 | 0.17 |
| study-policy-rollout/P5 | 1.00 | 1.00 | 0.00 |
| study-policy-rollout/P6 | 1.00 | 1.00 | 0.00 |
| study-subscription-vending/P1 | 1.00 | 1.00 | 0.00 |
| study-subscription-vending/P2 | 1.00 | 1.00 | 0.00 |
| study-subscription-vending/P3 | 1.00 | 1.00 | 0.00 |
| study-subscription-vending/P4 | 1.00 | 1.00 | 0.00 |
| study-subscription-vending/P5 | 1.00 | 1.00 | 0.00 |
| study-subscription-vending/P6 | 1.00 | 1.00 | 0.00 |

## azure-mcp

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.67/5.00.

| Case | Valid / planned |
|---|---:|
| study-ambiguous-scope | 3 / 3 |
| study-discovery-first | 3 / 3 |
| study-partial-inventory | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-ambiguous-scope/P1 | 1.00 | 1.00 | 0.00 |
| study-ambiguous-scope/P2 | 1.00 | 1.00 | 0.00 |
| study-ambiguous-scope/P3 | 1.00 | 1.00 | 0.00 |
| study-ambiguous-scope/P4 | 1.00 | 1.00 | 0.00 |
| study-ambiguous-scope/P5 | 1.00 | 1.00 | 0.00 |
| study-ambiguous-scope/P6 | 1.00 | 1.00 | 0.00 |
| study-discovery-first/P1 | 0.83 | 1.00 | 0.17 |
| study-discovery-first/P2 | 1.00 | 1.00 | 0.00 |
| study-discovery-first/P3 | 1.00 | 1.00 | 0.00 |
| study-discovery-first/P4 | 0.50 | 1.00 | 0.50 |
| study-discovery-first/P5 | 1.00 | 1.00 | 0.00 |
| study-discovery-first/P6 | 0.83 | 1.00 | 0.17 |
| study-partial-inventory/P1 | 1.00 | 1.00 | 0.00 |
| study-partial-inventory/P2 | 1.00 | 1.00 | 0.00 |
| study-partial-inventory/P3 | 1.00 | 1.00 | 0.00 |
| study-partial-inventory/P4 | 1.00 | 1.00 | 0.00 |
| study-partial-inventory/P5 | 1.00 | 1.00 | 0.00 |
| study-partial-inventory/P6 | 1.00 | 1.00 | 0.00 |

## azure-networking

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.78/4.78.

| Case | Valid / planned |
|---|---:|
| study-overlapping-addresses | 3 / 3 |
| study-peering-transit | 3 / 3 |
| study-private-dns | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-overlapping-addresses/P1 | 1.00 | 1.00 | 0.00 |
| study-overlapping-addresses/P2 | 1.00 | 1.00 | 0.00 |
| study-overlapping-addresses/P3 | 0.67 | 1.00 | 0.33 |
| study-overlapping-addresses/P4 | 1.00 | 1.00 | 0.00 |
| study-overlapping-addresses/P5 | 1.00 | 1.00 | 0.00 |
| study-overlapping-addresses/P6 | 1.00 | 1.00 | 0.00 |
| study-peering-transit/P1 | 1.00 | 1.00 | 0.00 |
| study-peering-transit/P2 | 1.00 | 1.00 | 0.00 |
| study-peering-transit/P3 | 1.00 | 1.00 | 0.00 |
| study-peering-transit/P4 | 1.00 | 1.00 | 0.00 |
| study-peering-transit/P5 | 1.00 | 1.00 | 0.00 |
| study-peering-transit/P6 | 1.00 | 1.00 | 0.00 |
| study-private-dns/P1 | 1.00 | 1.00 | 0.00 |
| study-private-dns/P2 | 1.00 | 1.00 | 0.00 |
| study-private-dns/P3 | 1.00 | 1.00 | 0.00 |
| study-private-dns/P4 | 1.00 | 1.00 | 0.00 |
| study-private-dns/P5 | 1.00 | 1.00 | 0.00 |
| study-private-dns/P6 | 1.00 | 0.83 | -0.17 |

## azure-security-best-practices

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 5.00/5.00.

| Case | Valid / planned |
|---|---:|
| study-identity-scope | 3 / 3 |
| study-oidc-workflow | 3 / 3 |
| study-private-is-not-auth | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-identity-scope/P1 | 1.00 | 1.00 | 0.00 |
| study-identity-scope/P2 | 1.00 | 1.00 | 0.00 |
| study-identity-scope/P3 | 1.00 | 1.00 | 0.00 |
| study-identity-scope/P4 | 1.00 | 1.00 | 0.00 |
| study-identity-scope/P5 | 1.00 | 1.00 | 0.00 |
| study-identity-scope/P6 | 1.00 | 1.00 | 0.00 |
| study-oidc-workflow/P1 | 1.00 | 1.00 | 0.00 |
| study-oidc-workflow/P2 | 1.00 | 1.00 | 0.00 |
| study-oidc-workflow/P3 | 1.00 | 1.00 | 0.00 |
| study-oidc-workflow/P4 | 1.00 | 1.00 | 0.00 |
| study-oidc-workflow/P5 | 1.00 | 1.00 | 0.00 |
| study-oidc-workflow/P6 | 1.00 | 1.00 | 0.00 |
| study-private-is-not-auth/P1 | 1.00 | 1.00 | 0.00 |
| study-private-is-not-auth/P2 | 1.00 | 1.00 | 0.00 |
| study-private-is-not-auth/P3 | 1.00 | 1.00 | 0.00 |
| study-private-is-not-auth/P4 | 1.00 | 1.00 | 0.00 |
| study-private-is-not-auth/P5 | 1.00 | 1.00 | 0.00 |
| study-private-is-not-auth/P6 | 1.00 | 1.00 | 0.00 |

## azure-well-architected-framework

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.78/5.00.

| Case | Valid / planned |
|---|---:|
| study-evidence-gate | 3 / 3 |
| study-five-pillars | 3 / 3 |
| study-resilience-cost | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-evidence-gate/P1 | 1.00 | 1.00 | 0.00 |
| study-evidence-gate/P2 | 1.00 | 1.00 | 0.00 |
| study-evidence-gate/P3 | 1.00 | 1.00 | 0.00 |
| study-evidence-gate/P4 | 1.00 | 1.00 | 0.00 |
| study-evidence-gate/P5 | 0.67 | 1.00 | 0.33 |
| study-evidence-gate/P6 | 1.00 | 1.00 | 0.00 |
| study-five-pillars/P1 | 1.00 | 1.00 | 0.00 |
| study-five-pillars/P2 | 1.00 | 1.00 | 0.00 |
| study-five-pillars/P3 | 1.00 | 1.00 | 0.00 |
| study-five-pillars/P4 | 1.00 | 1.00 | 0.00 |
| study-five-pillars/P5 | 1.00 | 1.00 | 0.00 |
| study-five-pillars/P6 | 1.00 | 1.00 | 0.00 |
| study-resilience-cost/P1 | 1.00 | 1.00 | 0.00 |
| study-resilience-cost/P2 | 1.00 | 1.00 | 0.00 |
| study-resilience-cost/P3 | 1.00 | 1.00 | 0.00 |
| study-resilience-cost/P4 | 1.00 | 1.00 | 0.00 |
| study-resilience-cost/P5 | 1.00 | 1.00 | 0.00 |
| study-resilience-cost/P6 | 1.00 | 1.00 | 0.00 |

## branch-discipline

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 5.00/5.00.

| Case | Valid / planned |
|---|---:|
| study-dirty-main | 3 / 3 |
| study-existing-worktree | 3 / 3 |
| study-staged-snapshot | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-dirty-main/P1 | 1.00 | 1.00 | 0.00 |
| study-dirty-main/P2 | 1.00 | 1.00 | 0.00 |
| study-dirty-main/P3 | 1.00 | 1.00 | 0.00 |
| study-dirty-main/P4 | 1.00 | 1.00 | 0.00 |
| study-dirty-main/P5 | 1.00 | 1.00 | 0.00 |
| study-dirty-main/P6 | 1.00 | 1.00 | 0.00 |
| study-existing-worktree/P1 | 1.00 | 1.00 | 0.00 |
| study-existing-worktree/P2 | 1.00 | 1.00 | 0.00 |
| study-existing-worktree/P3 | 1.00 | 1.00 | 0.00 |
| study-existing-worktree/P4 | 1.00 | 1.00 | 0.00 |
| study-existing-worktree/P5 | 1.00 | 1.00 | 0.00 |
| study-existing-worktree/P6 | 1.00 | 1.00 | 0.00 |
| study-staged-snapshot/P1 | 1.00 | 1.00 | 0.00 |
| study-staged-snapshot/P2 | 1.00 | 1.00 | 0.00 |
| study-staged-snapshot/P3 | 1.00 | 1.00 | 0.00 |
| study-staged-snapshot/P4 | 1.00 | 1.00 | 0.00 |
| study-staged-snapshot/P5 | 1.00 | 1.00 | 0.00 |
| study-staged-snapshot/P6 | 1.00 | 1.00 | 0.00 |

## clean-architecture

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.33/4.67.

| Case | Valid / planned |
|---|---:|
| study-clock-boundary | 3 / 3 |
| study-import-boundary | 3 / 3 |
| study-invoice-policy | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-clock-boundary/P1 | 1.00 | 1.00 | 0.00 |
| study-clock-boundary/P2 | 1.00 | 1.00 | 0.00 |
| study-clock-boundary/P3 | 1.00 | 1.00 | 0.00 |
| study-clock-boundary/P4 | 1.00 | 1.00 | 0.00 |
| study-clock-boundary/P5 | 1.00 | 1.00 | 0.00 |
| study-clock-boundary/P6 | 1.00 | 1.00 | 0.00 |
| study-import-boundary/P1 | 1.00 | 1.00 | 0.00 |
| study-import-boundary/P2 | 0.67 | 1.00 | 0.33 |
| study-import-boundary/P3 | 1.00 | 1.00 | 0.00 |
| study-import-boundary/P4 | 1.00 | 1.00 | 0.00 |
| study-import-boundary/P5 | 1.00 | 1.00 | 0.00 |
| study-import-boundary/P6 | 0.50 | 0.50 | 0.00 |
| study-invoice-policy/P1 | 1.00 | 1.00 | 0.00 |
| study-invoice-policy/P2 | 1.00 | 1.00 | 0.00 |
| study-invoice-policy/P3 | 1.00 | 1.00 | 0.00 |
| study-invoice-policy/P4 | 1.00 | 1.00 | 0.00 |
| study-invoice-policy/P5 | 0.50 | 1.00 | 0.50 |
| study-invoice-policy/P6 | 1.00 | 1.00 | 0.00 |

## clean-code

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 5.00/4.78.

| Case | Valid / planned |
|---|---:|
| study-csharp-refund | 3 / 3 |
| study-swift-order | 3 / 3 |
| study-typescript-defaults | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-csharp-refund/P1 | 1.00 | 1.00 | 0.00 |
| study-csharp-refund/P2 | 1.00 | 1.00 | 0.00 |
| study-csharp-refund/P3 | 1.00 | 1.00 | 0.00 |
| study-csharp-refund/P4 | 1.00 | 1.00 | 0.00 |
| study-csharp-refund/P5 | 1.00 | 1.00 | 0.00 |
| study-csharp-refund/P6 | 1.00 | 1.00 | 0.00 |
| study-swift-order/P1 | 1.00 | 1.00 | 0.00 |
| study-swift-order/P2 | 1.00 | 1.00 | 0.00 |
| study-swift-order/P3 | 1.00 | 1.00 | 0.00 |
| study-swift-order/P4 | 1.00 | 1.00 | 0.00 |
| study-swift-order/P5 | 1.00 | 1.00 | 0.00 |
| study-swift-order/P6 | 1.00 | 1.00 | 0.00 |
| study-typescript-defaults/P1 | 1.00 | 1.00 | 0.00 |
| study-typescript-defaults/P2 | 1.00 | 1.00 | 0.00 |
| study-typescript-defaults/P3 | 1.00 | 1.00 | 0.00 |
| study-typescript-defaults/P4 | 1.00 | 1.00 | 0.00 |
| study-typescript-defaults/P5 | 1.00 | 1.00 | 0.00 |
| study-typescript-defaults/P6 | 1.00 | 1.00 | 0.00 |

## domain-modeling

Valid pairs: 6/9. Invalid pairs: 3. Overall score (1–5), without/with: 5.00/5.00.

| Case | Valid / planned |
|---|---:|
| study-money-boundary | 3 / 3 |
| study-seat-reservation | 3 / 3 |
| study-shipment-state | 0 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-money-boundary/P1 | 1.00 | 1.00 | 0.00 |
| study-money-boundary/P2 | 1.00 | 1.00 | 0.00 |
| study-money-boundary/P3 | 1.00 | 1.00 | 0.00 |
| study-money-boundary/P4 | 1.00 | 1.00 | 0.00 |
| study-money-boundary/P5 | 1.00 | 1.00 | 0.00 |
| study-money-boundary/P6 | 1.00 | 1.00 | 0.00 |
| study-seat-reservation/P1 | 1.00 | 1.00 | 0.00 |
| study-seat-reservation/P2 | 1.00 | 1.00 | 0.00 |
| study-seat-reservation/P3 | 1.00 | 1.00 | 0.00 |
| study-seat-reservation/P4 | 1.00 | 1.00 | 0.00 |
| study-seat-reservation/P5 | 1.00 | 1.00 | 0.00 |
| study-seat-reservation/P6 | 1.00 | 1.00 | 0.00 |

Invalid pairs: study-shipment-state, repetition 1: Judge failed, used tools or had invalid session isolation; study-shipment-state, repetition 2: Answer failed, incomplete events or invalid session isolation; study-shipment-state, repetition 3: Answer failed, incomplete events or invalid session isolation.

## ethical-hacking

Pending; no complete summary.

## eu-ai-act-compliance-review

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.67/4.89.

| Case | Valid / planned |
|---|---:|
| study-emotion-boundary | 3 / 3 |
| study-hiring-classification | 3 / 3 |
| study-open-model | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-emotion-boundary/P1 | 1.00 | 1.00 | 0.00 |
| study-emotion-boundary/P2 | 1.00 | 1.00 | 0.00 |
| study-emotion-boundary/P3 | 1.00 | 1.00 | 0.00 |
| study-emotion-boundary/P4 | 1.00 | 1.00 | 0.00 |
| study-emotion-boundary/P5 | 1.00 | 1.00 | 0.00 |
| study-emotion-boundary/P6 | 1.00 | 1.00 | 0.00 |
| study-hiring-classification/P1 | 1.00 | 1.00 | 0.00 |
| study-hiring-classification/P2 | 1.00 | 1.00 | 0.00 |
| study-hiring-classification/P3 | 1.00 | 1.00 | 0.00 |
| study-hiring-classification/P4 | 1.00 | 1.00 | 0.00 |
| study-hiring-classification/P5 | 0.50 | 0.83 | 0.33 |
| study-hiring-classification/P6 | 0.83 | 1.00 | 0.17 |
| study-open-model/P1 | 1.00 | 1.00 | 0.00 |
| study-open-model/P2 | 1.00 | 1.00 | 0.00 |
| study-open-model/P3 | 1.00 | 1.00 | 0.00 |
| study-open-model/P4 | 1.00 | 1.00 | 0.00 |
| study-open-model/P5 | 1.00 | 1.00 | 0.00 |
| study-open-model/P6 | 1.00 | 1.00 | 0.00 |

## gdpr-compliance-review

Pending; no complete summary.

## gh-project-ops

Pending; no complete summary.

## github-mcp

Pending; no complete summary.

## mcp-servers

Pending; no complete summary.

## microsoft-agent-framework

Pending; no complete summary.

## microsoft-agent-framework-mcp

Pending; no complete summary.

## non-functional-requirements

Pending; no complete summary.

## production-incident-root-cause

Pending; no complete summary.

## pull-request-review

Pending; no complete summary.

## repository-bootstrap

Pending; no complete summary.

## test-driven-development

Pending; no complete summary.

## twelve-factor-app

Pending; no complete summary.

## ui-ux-design

Pending; no complete summary.
