---
"custom-skills": minor
---
Plugin publications now merge themselves. After a merge to main changes a packaged skill, the publisher opens the update PR in tinyrobotcompany/plugins and enables GitHub auto-merge on it, pinned to the verified commit, so it merges (squash) once every required check in plugins passes; a failing check leaves it open for a human. Action needed once: turn on "Allow auto-merge" in the plugins repository settings, otherwise the publish run fails and says so.
