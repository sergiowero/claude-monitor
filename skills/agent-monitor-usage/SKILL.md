---
description: Guide for using agent-monitor — monitoring Claude Code sessions, viewing activity, troubleshooting hooks, and querying via MCP
---

# Agent Monitor Usage Guide

## What is Agent Monitor?

Agent Monitor is a Claude Code plugin that captures all agent activity via hooks, stores events in SQLite, and provides both a terminal UI and MCP tools for exploring session data.

## Starting the Server

The server must be running before Claude Code can send hook events.

```bash
# Default: port 12345, DB at ./agent-monitor.db
bun run src/cli.ts serve

# Custom port and database location
bun run src/cli.ts serve --port 8080 --db /path/to/my.db
```

The server listens on `http://127.0.0.1:12345` and receives POST requests from the hook relay script.

## Using the Terminal UI

```bash
# Connect to default server
bun run src/cli.ts tui

# Connect to custom server
bun run src/cli.ts tui --server http://127.0.0.1:8080
```

### Key Bindings

| Key | Action |
|-----|--------|
| `tab` | Switch between Sessions and Live tabs |
| `up/down` | Navigate lists |
| `enter` | Select / drill into detail |
| `esc` | Go back |
| `p` | Cycle project filter (Sessions tab) |
| `q` | Quit |

### Views

- **Sessions**: Browse all captured sessions, filter by project
- **Live**: Real-time stream of events as they arrive (via SSE)
- **Event List**: All events for a selected session, color-coded by type
- **Event Detail**: Full JSON payload for a single event

## Querying via MCP

When the plugin is loaded, Claude has access to these MCP tools:

- `search_sessions` — Find sessions by project or date range
- `get_session_events` — Get all events for a session
- `get_recent_activity` — Recent events across all sessions
- `list_projects` — All monitored projects
- `get_session_summary` — Tool usage and event counts for a session
- `search_events` — Search events by keyword

Example: "Show me all the tools used in my last session" will trigger `get_session_summary`.

## How Hooks Work

The plugin registers hooks for all 9 Claude Code events:
- `PreToolUse`, `PostToolUse` — Before/after every tool call
- `Stop`, `SubagentStop` — When Claude or a subagent finishes
- `SessionStart`, `SessionEnd` — Session lifecycle
- `UserPromptSubmit` — Every user message
- `PreCompact` — Before context compaction
- `Notification` — System notifications

Each hook runs `hook-relay.sh`, which POSTs the event data to the server in the background and exits immediately (never blocks Claude).

## Troubleshooting

### Server not receiving events
1. Confirm the server is running: `curl http://127.0.0.1:12345/health`
2. Check that the plugin is loaded: run `/plugins` in Claude Code
3. Test manually: `echo '{"session_id":"test","cwd":"/tmp"}' | bash hooks/hook-relay.sh SessionStart`

### TUI shows "Cannot connect to server"
- Start the server first: `bun run src/cli.ts serve`
- Check if the port matches: default is 12345

### Database issues
- The DB file is created automatically when the server starts
- Location: `./agent-monitor.db` relative to where `serve` is run
- Use `--db /absolute/path` for a fixed location

### Events not appearing in MCP
- The MCP server reads the same DB file as the HTTP server
- Ensure `AGENT_MONITOR_DB` env var points to the correct DB path
- Restart Claude Code after changing `.mcp.json`

## Server API

| Method | Path | Description |
|--------|------|-------------|
| POST | `/hooks/:eventType` | Receive hook events |
| GET | `/sessions` | List sessions (?project=&limit=) |
| GET | `/sessions/:id/events` | Events for a session |
| GET | `/projects` | List distinct projects |
| GET | `/events/recent` | Recent events (?limit=) |
| GET | `/events/search` | Search events (?q=&limit=) |
| GET | `/events/live` | SSE stream for real-time updates |
| GET | `/health` | Health check |
