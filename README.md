# claude-mods

Small mods for [Claude Code](https://claude.com/claude-code).

## usage-band

A row of colored boxes above the prompt that is always there, showing:

- **Context**: how full the conversation's context window is, with tokens used and available.
- **5h** and **Week**: your plan's usage limits, with the time each one resets.
- **Cost**: the session's estimated cost, shown instead of the limits when you use an API key.

A box turns amber at 75% and red at 90%. The limits appear after Claude's first reply in a session, since Claude Code learns them from the server's answers. It works in the terminal, in VS Code and in the desktop app. Collapse the row with `[-]` or Ctrl+X Ctrl+A.

```
╭──────────────────────────╮ ╭──────────────────────╮ ╭───────────────────────╮
│ Context 34% ███░░░░░░░   │ │ 5h 23% ██░░░░░░░░    │ │ Week 41% ████░░░░░░   │
│    68k / 200k tokens     │ │     until 14:05      │ │   until Thu 09:00     │
╰──────────────────────────╯ ╰──────────────────────╯ ╰───────────────────────╯
```

### Install

At the prompt of a Claude Code terminal session:

```
/plugin install usage-band --marketplace Hemi131/claude-mods
```

Answer `y` to add the marketplace, then pick a scope (user scope makes it load in every session, VS Code included).

From a shell:

```sh
claude plugin install usage-band --marketplace Hemi131/claude-mods
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `Hemi131/claude-mods`, then Add plugin.

Mods are an early-access Claude Code feature and may need changes after a Claude Code update.

## License

Apache-2.0, see [LICENSE](LICENSE).
