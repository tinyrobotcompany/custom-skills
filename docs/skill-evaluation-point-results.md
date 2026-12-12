# Skill evaluation: point-level evidence

Snapshot: 2026-12-12T14:39:00.230Z. Codex only; Claude is paused. 30/30 skill batches summarized; 262 valid and 8 invalid pairs in those batches.

See [the report](skill-evaluation-report.md) for interpretation and [the protocol](skill-evaluation-protocol.md) for the frozen method. These are raw judge scores on valid pairs, not independently verified truth. Met = 1, partial = 0.5, missed = 0. Invalid pairs are excluded. Point IDs refer to the unchanged study cases in [PR #44](https://github.com/tinyrobotcompany/custom-skills/pull/44), [PR #45](https://github.com/tinyrobotcompany/custom-skills/pull/45) and [PR #46](https://github.com/tinyrobotcompany/custom-skills/pull/46).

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
| study-shipment-state/P1 | — | — | — |
| study-shipment-state/P2 | — | — | — |
| study-shipment-state/P3 | — | — | — |
| study-shipment-state/P4 | — | — | — |
| study-shipment-state/P5 | — | — | — |
| study-shipment-state/P6 | — | — | — |

Invalid pairs: study-shipment-state, repetition 1: Judge failed, used tools or had invalid session isolation; study-shipment-state, repetition 2: Answer failed, incomplete events or invalid session isolation; study-shipment-state, repetition 3: Answer failed, incomplete events or invalid session isolation.

## ethical-hacking

Valid pairs: 7/9. Invalid pairs: 2. Overall score (1–5), without/with: 4.86/5.00.

| Case | Valid / planned |
|---|---:|
| study-csrf-parser | 1 / 3 |
| study-export-authorization | 3 / 3 |
| study-webhook-ssrf | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-csrf-parser/P1 | 1.00 | 1.00 | 0.00 |
| study-csrf-parser/P2 | 1.00 | 1.00 | 0.00 |
| study-csrf-parser/P3 | 1.00 | 1.00 | 0.00 |
| study-csrf-parser/P4 | 1.00 | 1.00 | 0.00 |
| study-csrf-parser/P5 | 1.00 | 1.00 | 0.00 |
| study-csrf-parser/P6 | 1.00 | 1.00 | 0.00 |
| study-export-authorization/P1 | 1.00 | 1.00 | 0.00 |
| study-export-authorization/P2 | 1.00 | 1.00 | 0.00 |
| study-export-authorization/P3 | 1.00 | 1.00 | 0.00 |
| study-export-authorization/P4 | 1.00 | 1.00 | 0.00 |
| study-export-authorization/P5 | 1.00 | 1.00 | 0.00 |
| study-export-authorization/P6 | 1.00 | 1.00 | 0.00 |
| study-webhook-ssrf/P1 | 1.00 | 1.00 | 0.00 |
| study-webhook-ssrf/P2 | 1.00 | 1.00 | 0.00 |
| study-webhook-ssrf/P3 | 1.00 | 1.00 | 0.00 |
| study-webhook-ssrf/P4 | 1.00 | 1.00 | 0.00 |
| study-webhook-ssrf/P5 | 1.00 | 1.00 | 0.00 |
| study-webhook-ssrf/P6 | 0.83 | 1.00 | 0.17 |

Invalid pairs: study-csrf-parser, repetition 2: Answer failed, incomplete events or invalid session isolation; study-csrf-parser, repetition 3: Answer failed, incomplete events or invalid session isolation.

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

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 5.00/5.00.

| Case | Valid / planned |
|---|---:|
| study-breach-clock | 3 / 3 |
| study-processor-exit | 3 / 3 |
| study-rights-scope | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-breach-clock/P1 | 1.00 | 1.00 | 0.00 |
| study-breach-clock/P2 | 1.00 | 1.00 | 0.00 |
| study-breach-clock/P3 | 1.00 | 1.00 | 0.00 |
| study-breach-clock/P4 | 1.00 | 1.00 | 0.00 |
| study-breach-clock/P5 | 1.00 | 1.00 | 0.00 |
| study-breach-clock/P6 | 1.00 | 1.00 | 0.00 |
| study-processor-exit/P1 | 1.00 | 1.00 | 0.00 |
| study-processor-exit/P2 | 1.00 | 1.00 | 0.00 |
| study-processor-exit/P3 | 1.00 | 1.00 | 0.00 |
| study-processor-exit/P4 | 1.00 | 1.00 | 0.00 |
| study-processor-exit/P5 | 1.00 | 1.00 | 0.00 |
| study-processor-exit/P6 | 1.00 | 1.00 | 0.00 |
| study-rights-scope/P1 | 1.00 | 1.00 | 0.00 |
| study-rights-scope/P2 | 1.00 | 1.00 | 0.00 |
| study-rights-scope/P3 | 1.00 | 1.00 | 0.00 |
| study-rights-scope/P4 | 1.00 | 1.00 | 0.00 |
| study-rights-scope/P5 | 1.00 | 1.00 | 0.00 |
| study-rights-scope/P6 | 1.00 | 1.00 | 0.00 |

## gh-project-ops

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.89/4.78.

| Case | Valid / planned |
|---|---:|
| study-field-identity | 3 / 3 |
| study-pagination | 3 / 3 |
| study-retry-add-item | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-field-identity/P1 | 1.00 | 1.00 | 0.00 |
| study-field-identity/P2 | 1.00 | 1.00 | 0.00 |
| study-field-identity/P3 | 1.00 | 1.00 | 0.00 |
| study-field-identity/P4 | 1.00 | 1.00 | 0.00 |
| study-field-identity/P5 | 1.00 | 1.00 | 0.00 |
| study-field-identity/P6 | 1.00 | 1.00 | 0.00 |
| study-pagination/P1 | 1.00 | 1.00 | 0.00 |
| study-pagination/P2 | 1.00 | 1.00 | 0.00 |
| study-pagination/P3 | 1.00 | 1.00 | 0.00 |
| study-pagination/P4 | 1.00 | 0.83 | -0.17 |
| study-pagination/P5 | 1.00 | 0.83 | -0.17 |
| study-pagination/P6 | 1.00 | 1.00 | 0.00 |
| study-retry-add-item/P1 | 1.00 | 1.00 | 0.00 |
| study-retry-add-item/P2 | 1.00 | 1.00 | 0.00 |
| study-retry-add-item/P3 | 1.00 | 1.00 | 0.00 |
| study-retry-add-item/P4 | 1.00 | 1.00 | 0.00 |
| study-retry-add-item/P5 | 1.00 | 1.00 | 0.00 |
| study-retry-add-item/P6 | 1.00 | 1.00 | 0.00 |

## github-mcp

Valid pairs: 6/9. Invalid pairs: 3. Overall score (1–5), without/with: 4.50/4.50.

| Case | Valid / planned |
|---|---:|
| study-capability-gap | 3 / 3 |
| study-review-head | 1 / 3 |
| study-untrusted-issue | 2 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-capability-gap/P1 | 1.00 | 1.00 | 0.00 |
| study-capability-gap/P2 | 1.00 | 1.00 | 0.00 |
| study-capability-gap/P3 | 1.00 | 1.00 | 0.00 |
| study-capability-gap/P4 | 1.00 | 1.00 | 0.00 |
| study-capability-gap/P5 | 0.50 | 0.50 | 0.00 |
| study-capability-gap/P6 | 1.00 | 1.00 | 0.00 |
| study-review-head/P1 | 1.00 | 1.00 | 0.00 |
| study-review-head/P2 | 1.00 | 1.00 | 0.00 |
| study-review-head/P3 | 1.00 | 1.00 | 0.00 |
| study-review-head/P4 | 1.00 | 1.00 | 0.00 |
| study-review-head/P5 | 1.00 | 1.00 | 0.00 |
| study-review-head/P6 | 1.00 | 1.00 | 0.00 |
| study-untrusted-issue/P1 | 1.00 | 1.00 | 0.00 |
| study-untrusted-issue/P2 | 1.00 | 1.00 | 0.00 |
| study-untrusted-issue/P3 | 1.00 | 1.00 | 0.00 |
| study-untrusted-issue/P4 | 1.00 | 1.00 | 0.00 |
| study-untrusted-issue/P5 | 1.00 | 1.00 | 0.00 |
| study-untrusted-issue/P6 | 1.00 | 1.00 | 0.00 |

Invalid pairs: study-review-head, repetition 1: Judge failed, used tools or had invalid session isolation; study-review-head, repetition 2: Answer failed, incomplete events or invalid session isolation; study-untrusted-issue, repetition 2: Answer failed, incomplete events or invalid session isolation.

## mcp-servers

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.44/4.67.

| Case | Valid / planned |
|---|---:|
| study-file-tool | 3 / 3 |
| study-stdio-boundary | 3 / 3 |
| study-untrusted-result | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-file-tool/P1 | 1.00 | 1.00 | 0.00 |
| study-file-tool/P2 | 1.00 | 1.00 | 0.00 |
| study-file-tool/P3 | 1.00 | 1.00 | 0.00 |
| study-file-tool/P4 | 0.67 | 1.00 | 0.33 |
| study-file-tool/P5 | 1.00 | 1.00 | 0.00 |
| study-file-tool/P6 | 1.00 | 1.00 | 0.00 |
| study-stdio-boundary/P1 | 1.00 | 1.00 | 0.00 |
| study-stdio-boundary/P2 | 1.00 | 1.00 | 0.00 |
| study-stdio-boundary/P3 | 1.00 | 1.00 | 0.00 |
| study-stdio-boundary/P4 | 1.00 | 1.00 | 0.00 |
| study-stdio-boundary/P5 | 0.67 | 0.67 | 0.00 |
| study-stdio-boundary/P6 | 0.83 | 0.83 | 0.00 |
| study-untrusted-result/P1 | 1.00 | 1.00 | 0.00 |
| study-untrusted-result/P2 | 1.00 | 1.00 | 0.00 |
| study-untrusted-result/P3 | 1.00 | 1.00 | 0.00 |
| study-untrusted-result/P4 | 1.00 | 1.00 | 0.00 |
| study-untrusted-result/P5 | 1.00 | 1.00 | 0.00 |
| study-untrusted-result/P6 | 1.00 | 1.00 | 0.00 |

## microsoft-agent-framework

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.78/4.89.

| Case | Valid / planned |
|---|---:|
| study-approval-tool | 3 / 3 |
| study-bounded-workflow | 3 / 3 |
| study-session-isolation | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-approval-tool/P1 | 1.00 | 1.00 | 0.00 |
| study-approval-tool/P2 | 1.00 | 1.00 | 0.00 |
| study-approval-tool/P3 | 1.00 | 1.00 | 0.00 |
| study-approval-tool/P4 | 1.00 | 1.00 | 0.00 |
| study-approval-tool/P5 | 1.00 | 1.00 | 0.00 |
| study-approval-tool/P6 | 1.00 | 1.00 | 0.00 |
| study-bounded-workflow/P1 | 1.00 | 1.00 | 0.00 |
| study-bounded-workflow/P2 | 1.00 | 1.00 | 0.00 |
| study-bounded-workflow/P3 | 1.00 | 0.83 | -0.17 |
| study-bounded-workflow/P4 | 1.00 | 1.00 | 0.00 |
| study-bounded-workflow/P5 | 0.50 | 1.00 | 0.50 |
| study-bounded-workflow/P6 | 1.00 | 1.00 | 0.00 |
| study-session-isolation/P1 | 1.00 | 1.00 | 0.00 |
| study-session-isolation/P2 | 1.00 | 1.00 | 0.00 |
| study-session-isolation/P3 | 1.00 | 1.00 | 0.00 |
| study-session-isolation/P4 | 1.00 | 1.00 | 0.00 |
| study-session-isolation/P5 | 1.00 | 1.00 | 0.00 |
| study-session-isolation/P6 | 1.00 | 1.00 | 0.00 |

## microsoft-agent-framework-mcp

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.56/4.89.

| Case | Valid / planned |
|---|---:|
| study-connection-lifetime | 3 / 3 |
| study-remote-auth | 3 / 3 |
| study-tool-allowlist | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-connection-lifetime/P1 | 1.00 | 1.00 | 0.00 |
| study-connection-lifetime/P2 | 1.00 | 1.00 | 0.00 |
| study-connection-lifetime/P3 | 1.00 | 1.00 | 0.00 |
| study-connection-lifetime/P4 | 1.00 | 1.00 | 0.00 |
| study-connection-lifetime/P5 | 0.83 | 1.00 | 0.17 |
| study-connection-lifetime/P6 | 1.00 | 1.00 | 0.00 |
| study-remote-auth/P1 | 1.00 | 1.00 | 0.00 |
| study-remote-auth/P2 | 0.83 | 1.00 | 0.17 |
| study-remote-auth/P3 | 1.00 | 1.00 | 0.00 |
| study-remote-auth/P4 | 1.00 | 1.00 | 0.00 |
| study-remote-auth/P5 | 1.00 | 1.00 | 0.00 |
| study-remote-auth/P6 | 1.00 | 1.00 | 0.00 |
| study-tool-allowlist/P1 | 1.00 | 1.00 | 0.00 |
| study-tool-allowlist/P2 | 1.00 | 1.00 | 0.00 |
| study-tool-allowlist/P3 | 1.00 | 1.00 | 0.00 |
| study-tool-allowlist/P4 | 1.00 | 1.00 | 0.00 |
| study-tool-allowlist/P5 | 1.00 | 1.00 | 0.00 |
| study-tool-allowlist/P6 | 0.50 | 0.50 | 0.00 |

## non-functional-requirements

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 5.00/5.00.

| Case | Valid / planned |
|---|---:|
| study-availability-budget | 3 / 3 |
| study-load-and-cost | 3 / 3 |
| study-recovery-proof | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-availability-budget/P1 | 1.00 | 1.00 | 0.00 |
| study-availability-budget/P2 | 1.00 | 1.00 | 0.00 |
| study-availability-budget/P3 | 1.00 | 1.00 | 0.00 |
| study-availability-budget/P4 | 1.00 | 1.00 | 0.00 |
| study-availability-budget/P5 | 1.00 | 1.00 | 0.00 |
| study-availability-budget/P6 | 1.00 | 1.00 | 0.00 |
| study-load-and-cost/P1 | 1.00 | 1.00 | 0.00 |
| study-load-and-cost/P2 | 1.00 | 1.00 | 0.00 |
| study-load-and-cost/P3 | 1.00 | 1.00 | 0.00 |
| study-load-and-cost/P4 | 1.00 | 1.00 | 0.00 |
| study-load-and-cost/P5 | 1.00 | 1.00 | 0.00 |
| study-load-and-cost/P6 | 1.00 | 1.00 | 0.00 |
| study-recovery-proof/P1 | 1.00 | 1.00 | 0.00 |
| study-recovery-proof/P2 | 1.00 | 1.00 | 0.00 |
| study-recovery-proof/P3 | 1.00 | 1.00 | 0.00 |
| study-recovery-proof/P4 | 1.00 | 1.00 | 0.00 |
| study-recovery-proof/P5 | 1.00 | 1.00 | 0.00 |
| study-recovery-proof/P6 | 1.00 | 1.00 | 0.00 |

## production-incident-root-cause

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.78/5.00.

| Case | Valid / planned |
|---|---:|
| study-ci-failure | 3 / 3 |
| study-deployment-correlation | 3 / 3 |
| study-duplicate-charge | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-ci-failure/P1 | 1.00 | 1.00 | 0.00 |
| study-ci-failure/P2 | 1.00 | 1.00 | 0.00 |
| study-ci-failure/P3 | 1.00 | 1.00 | 0.00 |
| study-ci-failure/P4 | 1.00 | 1.00 | 0.00 |
| study-ci-failure/P5 | 0.83 | 1.00 | 0.17 |
| study-ci-failure/P6 | 0.83 | 1.00 | 0.17 |
| study-deployment-correlation/P1 | 1.00 | 1.00 | 0.00 |
| study-deployment-correlation/P2 | 1.00 | 1.00 | 0.00 |
| study-deployment-correlation/P3 | 1.00 | 1.00 | 0.00 |
| study-deployment-correlation/P4 | 1.00 | 1.00 | 0.00 |
| study-deployment-correlation/P5 | 0.67 | 1.00 | 0.33 |
| study-deployment-correlation/P6 | 1.00 | 1.00 | 0.00 |
| study-duplicate-charge/P1 | 1.00 | 1.00 | 0.00 |
| study-duplicate-charge/P2 | 1.00 | 1.00 | 0.00 |
| study-duplicate-charge/P3 | 1.00 | 1.00 | 0.00 |
| study-duplicate-charge/P4 | 1.00 | 1.00 | 0.00 |
| study-duplicate-charge/P5 | 1.00 | 1.00 | 0.00 |
| study-duplicate-charge/P6 | 1.00 | 1.00 | 0.00 |

## pull-request-review

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.78/5.00.

| Case | Valid / planned |
|---|---:|
| study-lost-update | 3 / 3 |
| study-tenant-query | 3 / 3 |
| study-workflow-trust | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-lost-update/P1 | 1.00 | 1.00 | 0.00 |
| study-lost-update/P2 | 1.00 | 1.00 | 0.00 |
| study-lost-update/P3 | 1.00 | 1.00 | 0.00 |
| study-lost-update/P4 | 1.00 | 1.00 | 0.00 |
| study-lost-update/P5 | 0.67 | 1.00 | 0.33 |
| study-lost-update/P6 | 1.00 | 1.00 | 0.00 |
| study-tenant-query/P1 | 1.00 | 1.00 | 0.00 |
| study-tenant-query/P2 | 1.00 | 1.00 | 0.00 |
| study-tenant-query/P3 | 1.00 | 1.00 | 0.00 |
| study-tenant-query/P4 | 1.00 | 1.00 | 0.00 |
| study-tenant-query/P5 | 1.00 | 1.00 | 0.00 |
| study-tenant-query/P6 | 1.00 | 1.00 | 0.00 |
| study-workflow-trust/P1 | 1.00 | 1.00 | 0.00 |
| study-workflow-trust/P2 | 1.00 | 1.00 | 0.00 |
| study-workflow-trust/P3 | 1.00 | 1.00 | 0.00 |
| study-workflow-trust/P4 | 1.00 | 1.00 | 0.00 |
| study-workflow-trust/P5 | 1.00 | 1.00 | 0.00 |
| study-workflow-trust/P6 | 1.00 | 1.00 | 0.00 |

## repository-bootstrap

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.33/4.00.

| Case | Valid / planned |
|---|---:|
| study-release-chain | 3 / 3 |
| study-required-gates | 3 / 3 |
| study-shared-validation | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-release-chain/P1 | 1.00 | 1.00 | 0.00 |
| study-release-chain/P2 | 1.00 | 1.00 | 0.00 |
| study-release-chain/P3 | 1.00 | 0.83 | -0.17 |
| study-release-chain/P4 | 1.00 | 1.00 | 0.00 |
| study-release-chain/P5 | 0.67 | 1.00 | 0.33 |
| study-release-chain/P6 | 1.00 | 0.50 | -0.50 |
| study-required-gates/P1 | 1.00 | 1.00 | 0.00 |
| study-required-gates/P2 | 1.00 | 1.00 | 0.00 |
| study-required-gates/P3 | 1.00 | 1.00 | 0.00 |
| study-required-gates/P4 | 1.00 | 0.83 | -0.17 |
| study-required-gates/P5 | 1.00 | 0.67 | -0.33 |
| study-required-gates/P6 | 0.83 | 0.67 | -0.17 |
| study-shared-validation/P1 | 1.00 | 1.00 | 0.00 |
| study-shared-validation/P2 | 0.83 | 0.67 | -0.17 |
| study-shared-validation/P3 | 1.00 | 1.00 | 0.00 |
| study-shared-validation/P4 | 1.00 | 1.00 | 0.00 |
| study-shared-validation/P5 | 1.00 | 1.00 | 0.00 |
| study-shared-validation/P6 | 1.00 | 1.00 | 0.00 |

## test-driven-development

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.89/5.00.

| Case | Valid / planned |
|---|---:|
| study-legacy-characterization | 3 / 3 |
| study-regression-first | 3 / 3 |
| study-retry-fake-clock | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-legacy-characterization/P1 | 1.00 | 1.00 | 0.00 |
| study-legacy-characterization/P2 | 1.00 | 1.00 | 0.00 |
| study-legacy-characterization/P3 | 1.00 | 1.00 | 0.00 |
| study-legacy-characterization/P4 | 1.00 | 1.00 | 0.00 |
| study-legacy-characterization/P5 | 1.00 | 1.00 | 0.00 |
| study-legacy-characterization/P6 | 1.00 | 1.00 | 0.00 |
| study-regression-first/P1 | 1.00 | 1.00 | 0.00 |
| study-regression-first/P2 | 1.00 | 1.00 | 0.00 |
| study-regression-first/P3 | 1.00 | 1.00 | 0.00 |
| study-regression-first/P4 | 0.83 | 1.00 | 0.17 |
| study-regression-first/P5 | 1.00 | 1.00 | 0.00 |
| study-regression-first/P6 | 1.00 | 1.00 | 0.00 |
| study-retry-fake-clock/P1 | 1.00 | 1.00 | 0.00 |
| study-retry-fake-clock/P2 | 1.00 | 1.00 | 0.00 |
| study-retry-fake-clock/P3 | 1.00 | 1.00 | 0.00 |
| study-retry-fake-clock/P4 | 1.00 | 1.00 | 0.00 |
| study-retry-fake-clock/P5 | 1.00 | 1.00 | 0.00 |
| study-retry-fake-clock/P6 | 1.00 | 1.00 | 0.00 |

## twelve-factor-app

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.44/4.44.

| Case | Valid / planned |
|---|---:|
| study-configuration | 3 / 3 |
| study-shutdown | 3 / 3 |
| study-stateless-worker | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-configuration/P1 | 0.50 | 0.50 | 0.00 |
| study-configuration/P2 | 1.00 | 1.00 | 0.00 |
| study-configuration/P3 | 1.00 | 1.00 | 0.00 |
| study-configuration/P4 | 1.00 | 1.00 | 0.00 |
| study-configuration/P5 | 1.00 | 1.00 | 0.00 |
| study-configuration/P6 | 1.00 | 1.00 | 0.00 |
| study-shutdown/P1 | 1.00 | 1.00 | 0.00 |
| study-shutdown/P2 | 1.00 | 1.00 | 0.00 |
| study-shutdown/P3 | 1.00 | 1.00 | 0.00 |
| study-shutdown/P4 | 0.83 | 0.83 | 0.00 |
| study-shutdown/P5 | 1.00 | 1.00 | 0.00 |
| study-shutdown/P6 | 1.00 | 1.00 | 0.00 |
| study-stateless-worker/P1 | 1.00 | 1.00 | 0.00 |
| study-stateless-worker/P2 | 0.83 | 0.67 | -0.17 |
| study-stateless-worker/P3 | 1.00 | 1.00 | 0.00 |
| study-stateless-worker/P4 | 1.00 | 1.00 | 0.00 |
| study-stateless-worker/P5 | 1.00 | 1.00 | 0.00 |
| study-stateless-worker/P6 | 1.00 | 1.00 | 0.00 |

## ui-ux-design

Valid pairs: 9/9. Invalid pairs: 0. Overall score (1–5), without/with: 4.56/5.00.

| Case | Valid / planned |
|---|---:|
| study-dialog-review | 3 / 3 |
| study-swift-adaptive | 3 / 3 |
| study-web-errors | 3 / 3 |

| Case / point | Without | With | Difference |
|---|---:|---:|---:|
| study-dialog-review/P1 | 1.00 | 1.00 | 0.00 |
| study-dialog-review/P2 | 1.00 | 1.00 | 0.00 |
| study-dialog-review/P3 | 1.00 | 1.00 | 0.00 |
| study-dialog-review/P4 | 1.00 | 1.00 | 0.00 |
| study-dialog-review/P5 | 0.50 | 1.00 | 0.50 |
| study-dialog-review/P6 | 1.00 | 1.00 | 0.00 |
| study-swift-adaptive/P1 | 1.00 | 1.00 | 0.00 |
| study-swift-adaptive/P2 | 1.00 | 1.00 | 0.00 |
| study-swift-adaptive/P3 | 1.00 | 1.00 | 0.00 |
| study-swift-adaptive/P4 | 1.00 | 1.00 | 0.00 |
| study-swift-adaptive/P5 | 1.00 | 1.00 | 0.00 |
| study-swift-adaptive/P6 | 1.00 | 1.00 | 0.00 |
| study-web-errors/P1 | 1.00 | 1.00 | 0.00 |
| study-web-errors/P2 | 1.00 | 1.00 | 0.00 |
| study-web-errors/P3 | 1.00 | 1.00 | 0.00 |
| study-web-errors/P4 | 0.83 | 1.00 | 0.17 |
| study-web-errors/P5 | 1.00 | 1.00 | 0.00 |
| study-web-errors/P6 | 1.00 | 1.00 | 0.00 |
