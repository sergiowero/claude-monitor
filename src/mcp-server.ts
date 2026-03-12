import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { createStorage } from "./storage/index.js";

export async function startMcpServer() {
  const dbPath = process.env.AGENT_MONITOR_DB ?? "./agent-monitor.db";
  const storage = createStorage("sqlite", dbPath);
  await storage.init();

  const server = new McpServer({
    name: "agent-monitor",
    version: "0.1.0",
  });

  server.tool(
    "search_sessions",
    "Search sessions by project path or date range",
    {
      project: z.string().optional().describe("Filter by project path"),
      limit: z.number().optional().describe("Max number of sessions to return"),
      since: z.string().optional().describe("ISO date string — only sessions after this date"),
    },
    async ({ project, limit, since }) => {
      const sessions = await storage.getSessions({
        projectPath: project,
        limit: limit ?? 20,
        since: since ? new Date(since) : undefined,
      });
      return { content: [{ type: "text", text: JSON.stringify(sessions, null, 2) }] };
    }
  );

  server.tool(
    "get_session_events",
    "Get all events for a specific session ID",
    {
      session_id: z.string().describe("The session ID to query"),
      limit: z.number().optional().describe("Max number of events to return"),
    },
    async ({ session_id, limit }) => {
      const events = await storage.getSessionEvents(session_id, limit);
      return { content: [{ type: "text", text: JSON.stringify(events, null, 2) }] };
    }
  );

  server.tool(
    "get_recent_activity",
    "Get most recent events across all sessions",
    {
      limit: z.number().optional().describe("Max number of events (default 50)"),
    },
    async ({ limit }) => {
      const events = await storage.getRecentEvents(limit ?? 50);
      return { content: [{ type: "text", text: JSON.stringify(events, null, 2) }] };
    }
  );

  server.tool(
    "list_projects",
    "List all monitored projects",
    {},
    async () => {
      const projects = await storage.listProjects();
      return { content: [{ type: "text", text: JSON.stringify(projects, null, 2) }] };
    }
  );

  server.tool(
    "get_session_summary",
    "Summary of a session: tools used, event counts by type",
    {
      session_id: z.string().describe("The session ID to summarize"),
    },
    async ({ session_id }) => {
      const events = await storage.getSessionEvents(session_id);
      const toolCounts: Record<string, number> = {};
      const typeCounts: Record<string, number> = {};

      for (const event of events) {
        typeCounts[event.eventType] = (typeCounts[event.eventType] ?? 0) + 1;
        if (event.toolName) {
          toolCounts[event.toolName] = (toolCounts[event.toolName] ?? 0) + 1;
        }
      }

      const summary = {
        sessionId: session_id,
        totalEvents: events.length,
        eventsByType: typeCounts,
        toolsUsed: toolCounts,
        firstEvent: events[0]?.createdAt,
        lastEvent: events[events.length - 1]?.createdAt,
      };
      return { content: [{ type: "text", text: JSON.stringify(summary, null, 2) }] };
    }
  );

  server.tool(
    "search_events",
    "Search events by keyword in payload, event type, or tool name",
    {
      query: z.string().describe("Search query"),
      limit: z.number().optional().describe("Max number of results (default 50)"),
    },
    async ({ query, limit }) => {
      const events = await storage.searchEvents(query, limit ?? 50);
      return { content: [{ type: "text", text: JSON.stringify(events, null, 2) }] };
    }
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

// Auto-start when run directly (e.g., from Claude Code plugin .mcp.json)
if (import.meta.main) {
  await startMcpServer();
}
