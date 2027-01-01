# ADR 0004 — Protect local assurance evidence on Simon’s Mac

**Proposed · 31 December 2026** · Owner for approval is Simon.

## Context

Simon accepted separate issuance and verification in [ADR 0003](https://github.com/tinyrobotcompany/custom-skills/blob/ae50b94b557cd0d4351fef9b1d2fba7df7e980ea/docs/adr/0003-assurance-evidence.md). This proposal covers how to deploy that architecture. The offline validator and Node observer reached main through [PR #81](https://github.com/tinyrobotcompany/custom-skills/pull/81) and [PR #82](https://github.com/tinyrobotcompany/custom-skills/pull/82).

A coding agent can write files as the logged-in user. That includes convincing test logs, reviewer responses and copies of global instructions. A signature only helps if the author cannot choose the signing inputs or change the verifier. Tests themselves run arbitrary project code. The first pilot covers high-risk Node changes with one Codex or Claude author on one Mac.

## Proposed decision

Use a local collector and a smaller issuer, each under a different non-admin, non-login service account. Install them as system services with explicit identities, fixed executable paths and administrator-owned runtime, dependencies and configuration. Separate their writable directories. Use the [Apple launchd system service model](https://developer.apple.com/library/archive/documentation/MacOSX/Conceptual/BPSystemStartup/Chapters/CreatingLaunchdJobs.html). Keep the weekly skills sync and the developer’s Homebrew installation outside this trust boundary.

- Simon approves scope, policy and individual assignments through an independently authenticated operator channel. A process running as the author cannot grant approval. Prove this before enrolling a real repository.
- The collector owns job state, checks approvals, supervises isolated executions and captures results directly. Run project tests inside a fresh disposable VM per observation, with no network, credentials, writable host mounts or access to service sockets. The supervisor stays outside. A separate restricted reviewer process gets only the approved prompt and access to its designated provider.
- The issuer accepts completed jobs only from the collector. It loads the approved policy independently, checks the evidence and signs with a fixed issuer-only key. It never runs project code, Git hooks or a reviewer. Remove the prototype’s per-job key input before any real issuance.
- The independent verifier pins the public key and policy outside the submission. A protected base-owned validation step must reject missing or invalid evidence for in-scope changes before executing PR code. Keep the existing five required checks and the separate hosted Codex Review.

## Alternatives considered

| Option | Assessment |
| --- | --- |
| User LaunchAgent and private files | Simple installation. The author shares the owner’s permissions and can replace inputs. |
| Single service running tests and signing | Fewer processes. A test could acquire signing authority. |
| Hosted collection only | Easier central administration. Cannot witness local pre-implementation runs and moves feedback past the push. |

## Consequences

The Mac must be available for issuance. VM startup, reviewer usage and operator approvals add time. A compromised collector can misrepresent observations. A compromised administrator, host or issuer invalidates the boundary. Isolation limits host access but cannot make a dishonest test meaningful. Independent review must still challenge missing behaviours and weak assertions.

## Implementation and validation

Follow the [pilot plan and refusal tests](../protected-local-runner.md). First separate key custody with ephemeral fixtures. Then demonstrate isolation and authenticated approval on a disposable installation. Exercise Switchboard and private verification in shadow mode before proposing enforcement. Each behaviour change needs failing tests first. No accounts, key creation, reviewer calls, workflow changes or live activation are authorised by this proposal.

## Review trigger

Revisit after the first pilot, after any trust failure, or before adding another host, language, reviewer provider or transfer service. Simon must approve the deployment design, credential custody and transport before provisioning.
