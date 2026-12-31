# ADR 0003 — Separate evidence issuance from verification

Accepted by Simon on 30 December 2026 for the architecture. Live activation is pending.

## Context and alternatives

An author can recreate a matching reference and record. Leaving both under author control gives fast feedback but cannot establish provenance. Generating evidence only in hosted CI moves discovery past the push and cannot witness local review. A protected local runner with independent verification supports both checkpoints at the cost of managing identities and a private handoff.

## Decision

A separate local account runs trusted release code and owns its evidence directory and signing key. It collects the approved policy, observed test results and completed reviews through controlled channels. The issuer assembles the record, applies the offline checks and signs only passing evidence. No PR code or author-selected command runs with signing authority.

An independent verifier uses a pinned public key and expected policy obtained outside the submission. It verifies the signature over the policy and record, then repeats the checks. The implementation uses Node's built-in Ed25519 support. The signed bundle is private and travels separately from Git commits so it can identify the final head. No reviewer output belongs in public PR metadata.

## Consequences and validation

The signer vouches for its inputs. A signature cannot establish that an upstream collector ran the tests. The issuer account, trusted installation, collector isolation and public key pin are all required. The author must have no access to write any of them. A compromised issuer or an author-controlled verifier invalidates this guarantee.

The tooling owner first tests both sides with ephemeral keys, changed policies, altered records and invalid observations. Before activation Simon provisions the separate identity and approves transport and key custody. The CI maintainer must bind policy to the current PR event and verify using base-owned code before executing untrusted code in the existing validation job. Test denial from the author account and key rotation before enabling enforcement. On compromise revoke the pin, stop issuance and require fresh evidence under a replacement key. Never accept unsigned evidence as fallback. Revisit after the pilot or a change to the trust boundary.
