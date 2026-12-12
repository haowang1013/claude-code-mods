# session-status

A Claude Code mod that draws a small stats band above the prompt:

```
Busy 02:06 · 9 turns · 15 tool calls          Context 13% · 15.0k in (100% cached) 72 out
Bash 4 · Read 3                                                       $0.99  Hide session

Session  5f0c2d1e-7a3b-4c9d-8e6f-1b2a3c4de21a
Folder   C:\Users\me\.claude\projects\C--code-my-app
```

- **Busy time** counts only the time the main agent is working, not idle time between turns.
- **Turns and tool calls** are counted for the session, with the top three tools by name.
- **Subagents** show their summed run time and run count once one has run.
- **Tokens** show total input (with the share served from the prompt cache) and output.
- **Context and cost** come from the session's own measurements and update after each turn.
- **Session**: press `Show session` to see the session id and the folder its transcript is stored in: the transcript is `<id>.jsonl` there, and subagent transcripts are under `<id>/subagents/`. Press `Hide session` to fold it away again. It follows a `/clear` or a resume to the new id.

The busy time, turns and tool calls also appear in the status line while the agent works.

Install it from the marketplace in this repository; see the repository README.
