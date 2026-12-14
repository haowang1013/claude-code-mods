# claude-code-mods

**Moved.** The session-status mod now lives in Directive Games' agent-skills repo, under
`plugins/session-status`, and that repo is the plugin marketplace. This repo is archived.

To switch an existing install:

```
/plugin uninstall session-status@claude-code-mods
/plugin marketplace remove claude-code-mods
/plugin marketplace add directivegames/agent-skills
/plugin install session-status@directivegames
```

## License

MIT
