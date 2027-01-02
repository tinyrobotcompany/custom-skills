# S10 — Publish the approved backlog

Switchboard PRD BKL-01 through BKL-08 and BRF-01 through BRF-05, ADRs 0010 and 0011.

1. After Simon asks to publish, require completed S9, Plan tab approval A5 of the latest recorded backlog and intact inputs. Use the pinned workflow and verified repository. No generic step command may skip or complete S10.
   Validate board limits before A5. Allow a replacement only for a verified incompatible legacy approval before S10 begins, with a new Plan tab A5 decision. Never change the approved file.
2. The planner uses its own GitHub permissions for writes. Confirm the organisation project from intake before publishing. Create it only when requested. Check access, board fields and all existing IDs before writing. Never guess a destination.
3. Publish only approved epics and children. Preserve their titles, brief sections and labels. Resolve parents to native sub-issues and parent links, and dependencies to real issue numbers. Set Status and Priority. Resume by project ID without duplicate issues or board items. Leave closed issues untouched and stop on ambiguity.
4. The state writer only reads GitHub. Verify the complete mapping to repository issues and the selected project, including labels, parent links, dependencies, bodies and fields. Incomplete evidence leaves S10 open. Save a private board.json under the Switchboard contract and record completion with the board URL. Stop before S11.

## Checkpoint

With offline fixtures, interrupt publication, resume it, and verify one epic, a Ready child and a blocked child appear once. After explicit publication on a real plan, Simon can inspect the GitHub project and use Open in Factory to compare the issue list. Starting agents and upgrading the workflow are outside S10.
