# CLAUDE.md

The project guide lives in AGENTS.md, so every coding agent reads the same rules.

@AGENTS.md

## Claude Code specifics

- `.claude/settings.json` wires `scripts/agent-check.sh` as a `PostToolUse` hook. When it reports a problem, fix the file before you continue.
- `.claude/skills/add-endpoint` is the workflow for a new API endpoint.
- Before reporting a task as done, run the full check line from AGENTS.md and review the diff once more. For a change that touches both sides, ask an independent subagent to review it with the files and the goal, not with your conclusions.
