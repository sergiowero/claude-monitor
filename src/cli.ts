#!/usr/bin/env bun
import { createStorage } from "./storage/index.js";
import { createServer } from "./server.js";

const args = process.argv.slice(2);
const command = args[0];

function getFlag(name: string, defaultValue: string): string {
  const idx = args.indexOf(`--${name}`);
  if (idx !== -1 && args[idx + 1]) return args[idx + 1];
  return defaultValue;
}

if (command === "serve") {
  const port = parseInt(getFlag("port", "12345"));
  const dbPath = getFlag("db", "./agent-monitor.db");

  const storage = createStorage("sqlite", dbPath);
  await storage.init();

  const server = createServer(storage, port);
  console.log(`Agent Monitor server running on http://127.0.0.1:${server.port}`);
  console.log(`Database: ${dbPath}`);

  process.on("SIGINT", async () => {
    console.log("\nShutting down...");
    await storage.close();
    process.exit(0);
  });
} else if (command === "tui") {
  const dbPath = getFlag("db", "./agent-monitor.db");
  const serverUrl = getFlag("server", "http://127.0.0.1:12345");

  const storage = createStorage("sqlite", dbPath);
  await storage.init();

  const { renderTUI } = await import("./tui/App.js");
  renderTUI({ storage, serverUrl });
} else if (command === "mcp") {
  const { startMcpServer } = await import("./mcp-server.js");
  await startMcpServer();
} else {
  console.log(`agent-monitor — Monitor all Claude Code activity

Usage:
  agent-monitor serve [--port 12345] [--db ./agent-monitor.db]
  agent-monitor tui   [--db ./agent-monitor.db] [--server http://127.0.0.1:12345]
  agent-monitor mcp

Commands:
  serve   Start the HTTP server that receives hook events
  tui     Launch the terminal UI for exploring sessions and events
  mcp     Start the MCP server (stdio transport)`);
}
