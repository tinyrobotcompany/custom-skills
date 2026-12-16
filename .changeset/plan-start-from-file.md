---
"custom-skills": minor
---
The planner can now be started by Switchboard's New plan button: `plan-state start --from <plan>/start.json` reads the idea, repository, agent and terminal from the start file Switchboard writes, private to Simon, so the idea never reaches a command line or a terminal. The file must be the plan's own `start.json`, a plain file no one else can read, with exactly its fields; anything else is refused and nothing starts. A new repository may now name the folder it is created in.
