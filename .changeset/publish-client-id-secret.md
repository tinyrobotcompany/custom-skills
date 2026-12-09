---
"custom-skills": patch
---
Plugin publication now reads the GitHub App client ID `PLUGIN_PUBLISH_CLIENT_ID` from either an Actions variable or an Actions secret. Publication previously failed with "Missing PLUGIN_PUBLISH_CLIENT_ID" when the ID was saved as a secret. No action is needed.
