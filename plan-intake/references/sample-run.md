# A sample run of S1 to S4

The commands the planner runs for one plan on an existing repository, in order, with Simon's answers as
he might give them. `plan-state` stands for `node <skills>/plan/scripts/plan-state.mjs --plan <state>/plans/plant-care` (by
its absolute path), `plan-tab <kind> <target> ["text"]` for a reply Simon gives in the Plan tab (Switchboard
writes it to `replies/` and sends the notice line),
and `$REPO` for the repository's path. `scripts/tests/plan-skills.test.mjs` runs every line below against
`scripts/tests/fixtures/plan-intake-repo` and checks the plan state after each one. A line marked
`# refused` must be refused and leave the plan unchanged.

Between the commands the planner talks to Simon: it records the idea, tells him how many questions wait and to
answer them in the Plan tab, one at a time, and stops while the plan waits for him.

```sh
# S1: the idea and the repository
plan-state start --idea "A small web app that reminds people to water their house plants" --repo-path "$REPO" --repo-name tinyrobotcompany/plant-care --existing --agent claudeCode --terminal sb-plan-1
plan-state step S1 done --note "Understood: a web app for people with a few house plants who forget to water them. It reminds them on the day each plant needs water. It builds on the existing plant-care repository."

# S2: read the repository (README, PRD, ADRs, AGENTS.md, issues and labels); change nothing in it
plan-state step S2 working
plan-state step S2 done --note "README: web app, npm test. PRD: PC-01 add a plant, PC-02 reminders; users are people who forget to water plants. ADR 0001: Next.js in frontend/. AGENTS.md: tests first, PRs under 100 KB. No open issues."

# S3: every base question, in the order of the recorded workflow copy; the scan proposes answers
plan-state step S3 working
plan-state ask Q-01 --proposed "People with a few house plants who forget to water them (docs/PRD.md)" --option "People with a few house plants who forget to water them" --option "Plant shops"
plan-state ask Q-02 --option "Simon only" --option "The public"
plan-state ask Q-03 --option "Simon is the owner" --option "A customer, with a quote"
plan-state ask Q-04 --option "Simon gets a reminder on the right day for each plant"
plan-state ask Q-05 --option "Sensors and automatic watering" --option "Native mobile apps"
plan-state ask Q-06 --option "No fixed date"
plan-state ask Q-07 --proposed "Web (ADR 0001: Next.js in frontend/)" --option "Web" --option "Web and iOS"
plan-state ask Q-08 --proposed "Existing: tinyrobotcompany/plant-care" --option "Existing: tinyrobotcompany/plant-care"
plan-state ask Q-09 --option "Yes, as it is" --option "No: see the layers that don't fit"
plan-state ask Q-10 --option "None"
plan-state ask Q-11 --option "Simon"
plan-state ask Q-12 --option "Must stay under 5 euros a month"
plan-state ask Q-13 --option "Azure, default region" --option "Local only"
plan-state ask Q-14 --option "An email service for reminders" --option "None"
plan-state ask Q-15 --option "None" --option "An email service, under 5 euros a month"
plan-state ask Q-16 --option "Email addresses only" --option "No personal data"
plan-state ask Q-17 --option "Each user sees only their own plants; accounts needed"
plan-state ask Q-18 --option "Claude Code" --option "Codex" --option "Both"
plan-state ask Q-19 --option "PLC, on a new project board"
plan-state ask Q-20 --option "Private" --option "Open source, MIT"
plan-state ask Q-21 --option "Add one plant and get one reminder"
plan-state wait answers --step S3
plan-state step S3 done   # refused: only Simon's answers end the wait

# Simon answers in the Plan tab (replies after the notice line); the writer's `answer` stands in for them here,
# as it records an answer he types in the terminal anyway
plan-state answer Q-01 --text "People with a few house plants who forget to water them"
plan-state answer Q-02 --text "The public"
plan-state answer Q-03 --status notApplicable --text "Simon is the owner"
plan-state answer Q-04 --text "Simon gets a reminder on the right day for each of his plants"
plan-state answer Q-05 --text "Sensors, automatic watering and native mobile apps"
plan-state answer Q-06 --text "No fixed date"
plan-state answer Q-07 --status later
plan-state answer Q-08 --text "Existing: tinyrobotcompany/plant-care"
plan-state answer Q-09 --text "Yes, as it is"
plan-state answer Q-10 --text "None"
plan-state answer Q-11 --text "Simon"
plan-state answer Q-12 --text "Must stay under 5 euros a month"
plan-state answer Q-13 --status later
plan-state answer Q-14 --text "An email service for reminders"
plan-state answer Q-15 --text "An email service, under 5 euros a month"
plan-state answer Q-16 --text "Email addresses only"
plan-state answer Q-17 --text "Each user sees only their own plants; accounts needed"
plan-state answer Q-18 --text "Claude Code"
plan-state answer Q-19 --text "PLC, on a new project board"
plan-state answer Q-20 --text "Private"
plan-state answer Q-21 --text "Add one plant and get one reminder"
plan-state step S3 done   # refused: Q-07 and Q-13 were left for later, so ask them again
plan-state wait answers --step S3
plan-tab answer Q-07 "Web"
plan-state replies
plan-state wait answers --step S3   # one answer ends the wait, so wait again for each question still left for later
plan-tab answer Q-13 "Azure, default region"
plan-state replies
plan-state step S3 done

# S4: follow-up questions for this project, only after every base question is answered
plan-state step S4 working
plan-state ask F-01 --text "How should reminders reach people: email, web push, or both? (This blocks the plan.)" --option "Email" --option "Web push" --option "Both"
plan-state ask F-02 --text "Should a plant's watering interval change with the season?" --option "Yes" --option "No" --not-blocking
plan-state wait answers --step S4
plan-tab answer F-01 "Email"
plan-tab later F-02
plan-state replies
plan-state wait followUpsDone   # no more questions: wait for Simon to say so in the Plan tab
plan-tab moreFollowUps S4 "What about reminders while I am away?"
plan-state replies
plan-state ask F-03 --text "Should reminders pause while you are away? (This blocks the plan.)" --option "Yes, with a holiday mode" --option "No"
plan-state wait answers --step S4
plan-state answer F-03 --text "Yes, with a holiday mode"
plan-state wait followUpsDone
plan-tab followUpsDone S4
plan-state replies
plan-state step S4 done
```

F-02 does not block the plan, so it was left for later. It becomes a `type:decision` issue when the backlog
is created (S9 and S10).
