# Agent Monitor

Claude Code plugin that captures all agent activity via hooks into SQLite, with a TUI and MCP server.

## Tech Stack

- **Runtime**: Bun (uses `bun:sqlite` for DB, `Bun.serve` for HTTP)
- **TUI**: Ink 5 (React for CLI) with React 18
- **MCP**: `@modelcontextprotocol/sdk` (stdio transport)
- **Build**: `bun build --compile` for single executables

## Key Architecture

- `hooks/hook-relay.sh` — Single bash script for all 9 hook events. POSTs JSON to `http://127.0.0.1:12345/hooks/:eventType` in the background, always exits 0. Never blocks Claude.
- `src/server.ts` — HTTP server with REST API + SSE. All state goes through `StorageAdapter`.
- `src/storage/sqlite-adapter.ts` — SQLite via `bun:sqlite` with WAL mode. Tables: `sessions`, `events`.
- `src/mcp-server.ts` — Standalone stdio MCP server reading from the same SQLite DB.
- `src/tui/*.tsx` — Ink components fetching from the HTTP API.

## Commands

```bash
bun run serve          # Start HTTP server on :12345
bun run tui            # Launch terminal UI
bun run build          # Compile to single executable
```

## Conventions

- Storage uses an adapter interface (`StorageAdapter`) — all DB access goes through it
- Server returns `{}` on hook POST — never interfere with Claude's pipeline
- Hook relay runs curl in background with `&` — latency must be zero
- TSX files use React 18 with `react-jsx` transform
- No test framework configured yet — verify manually with curl

## DB Schema

```sql
sessions(session_id TEXT PK, project_path TEXT, started_at TEXT, ended_at TEXT)
events(id INTEGER PK AUTO, session_id TEXT, project_path TEXT, event_type TEXT, tool_name TEXT, payload TEXT, created_at TEXT)
```

## Default Port

12345 — hardcoded in `hook-relay.sh`, configurable via `--port` flag in server CLI.
