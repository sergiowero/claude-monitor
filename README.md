# Agent Monitor

Monitor all Claude Code agent activity via hooks — SQLite storage, terminal UI (Ink), and MCP server for querying past sessions.

## Architecture

```
Claude Code ──→ Hooks (hook-relay.sh) ──→ HTTP Server (:12345) ──→ SQLite
                                                │
                                          SSE ──┤──→ TUI (Ink)
                                                │
                                          MCP Server ──→ Claude queries
```

- **9 Hooks**: `PreToolUse`, `PostToolUse`, `Stop`, `SubagentStop`, `SessionStart`, `SessionEnd`, `UserPromptSubmit`, `PreCompact`, `Notification` — all captured via a single relay script that POSTs to the server in the background (never blocks Claude)
- **HTTP Server**: Bun on port 12345, REST API + SSE for live streaming
- **TUI**: Ink-based terminal UI — browse sessions, inspect events, watch live activity
- **MCP Server**: Stdio server exposing tools so Claude can search and summarize past sessions

## Quick Start

```bash
# Install dependencies
bun install

# Start the server (must be running for hooks to work)
bun run serve

# In another terminal, launch the TUI
bun run tui
```

## Plugin Installation

1. Clone this repo
2. Install as a Claude Code plugin
3. Start the server: `bun run serve`

Once loaded, all Claude Code activity in any project is automatically captured.

## CLI

```
agent-monitor serve [--port 12345] [--db ./agent-monitor.db]
agent-monitor tui   [--server http://127.0.0.1:12345]
```

## TUI Key Bindings

| Key | Action |
|-----|--------|
| `tab` | Switch between Sessions / Live tabs |
| `up` / `down` | Navigate lists |
| `enter` | Select / drill into detail |
| `esc` | Go back |
| `p` | Cycle project filter |
| `q` | Quit |

## MCP Tools

| Tool | Description |
|------|-------------|
| `search_sessions` | Search sessions by project or date range |
| `get_session_events` | Get events for a specific session |
| `get_recent_activity` | Recent events across all sessions |
| `list_projects` | List all monitored projects |
| `get_session_summary` | Tools used and event counts for a session |
| `search_events` | Search events by keyword |

## HTTP API

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/hooks/:eventType` | Receive hook events |
| `GET` | `/sessions` | List sessions (`?project=`&`limit=`) |
| `GET` | `/sessions/:id/events` | Events for a session |
| `GET` | `/projects` | List distinct projects |
| `GET` | `/events/recent` | Recent events (`?limit=`) |
| `GET` | `/events/search` | Search events (`?q=`&`limit=`) |
| `GET` | `/events/live` | SSE stream |
| `GET` | `/health` | Health check |

## Building

Builds to single executables via `bun build --compile`:

```bash
bun run build                    # Native platform
bun run build:darwin-arm64       # macOS Apple Silicon
bun run build:darwin-x64         # macOS Intel
bun run build:linux-x64          # Linux x64
bun run build:linux-arm64        # Linux ARM64
bun run build:windows-x64        # Windows x64
bun run build:windows-arm64      # Windows ARM64
```

Outputs `dist/agent-monitor` (or `.exe`) and `dist/agent-monitor-mcp`.

## Project Structure

```
.claude-plugin/plugin.json       # Plugin manifest
hooks/hooks.json                 # All 9 hook events configured
hooks/hook-relay.sh              # Single script — POSTs to server
.mcp.json                        # MCP server config (stdio)
src/
  cli.ts                         # CLI entry: serve / tui
  server.ts                      # Bun.serve HTTP server
  mcp-server.ts                  # MCP server (stdio, same DB)
  types.ts                       # Shared types
  storage/
    types.ts                     # StorageAdapter interface
    sqlite-adapter.ts            # SQLite implementation (bun:sqlite)
    index.ts                     # Factory
  tui/
    App.tsx                      # Main Ink app
    SessionList.tsx              # Browse sessions
    EventList.tsx                # Events for a session
    EventDetail.tsx              # Full payload view
    LiveView.tsx                 # Real-time event tail
skills/agent-monitor-usage/
  SKILL.md                       # Usage and troubleshooting guide
build.ts                         # Cross-platform build script
```

## License

MIT
