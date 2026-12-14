---
"custom-skills": minor
---
Skill evaluations can now resume after quota limits, rate limits and timeouts: calls that returned no answer are logged and run again on resume instead of becoming permanent gaps. A shared ledger with `--max-calls` caps live calls per engine across a campaign, and every summary reports mean token usage per call. Codex test sessions ignore the personal `config.toml`, so MCP servers and plugins no longer leak into measurements. Start a fresh output folder for protocol 4 runs.
