# session-status

A Claude Code mod that draws a small stats band above the prompt:

```
Busy 02:06 · 9 turns · 15 tool calls          Context 13% · 15.0k in (100% cached) 72 out
Bash 4 · Read 3                                                                      $0.99
```

- **Busy time** counts only the time the main agent is working, not idle time between turns.
- **Turns and tool calls** are counted for the session, with the top three tools by name.
- **Subagents** show their summed run time and run count once one has run.
- **Tokens** show total input (with the share served from the prompt cache) and output.
- **Context and cost** come from the session's own measurements and update after each turn.

The busy time, turns and tool calls also appear in the status line while the agent works.

Install it from the marketplace in this repository; see the repository README.
