# claude-code-mods

Mods for Claude Code: small plugins that change its interface.

| Mod | What it does |
| --- | --- |
| [session-status](session-status) | Stats band above the prompt: busy time, turns, tool calls by name, subagent time, tokens, context fill and cost. |

## Install

In Claude Code:

```
/plugin marketplace add haowang1013/claude-code-mods
/plugin install session-status@claude-code-mods
```

Restart the session, or run it with `claude --plugin-dir <path to a mod folder>` to try one without installing.

## License

MIT
