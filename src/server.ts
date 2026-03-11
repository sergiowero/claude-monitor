import type { StorageAdapter } from "./storage/index.js";

type SSEClient = {
  controller: ReadableStreamDefaultController;
};

export function createServer(storage: StorageAdapter, port: number) {
  const sseClients = new Set<SSEClient>();

  function broadcastSSE(event: Record<string, any>) {
    const data = `data: ${JSON.stringify(event)}\n\n`;
    for (const client of sseClients) {
      try {
        client.controller.enqueue(data);
      } catch {
        sseClients.delete(client);
      }
    }
  }

  const server = Bun.serve({
    port,
    async fetch(req) {
      const url = new URL(req.url);
      const path = url.pathname;

      // CORS headers for local use
      const headers = {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      };

      try {
        // POST /hooks/:eventType
        if (req.method === "POST" && path.startsWith("/hooks/")) {
          const eventType = path.slice("/hooks/".length);
          const body = await req.json();

          const sessionId = body.session_id ?? "unknown";
          const projectPath = body.cwd ?? body.project_path ?? "unknown";
          const toolName = body.tool_name ?? body.tool?.name ?? undefined;

          await storage.upsertSession(sessionId, projectPath);
          await storage.saveEvent({
            sessionId,
            projectPath,
            eventType,
            toolName,
            payload: body,
            createdAt: new Date(),
          });

          if (eventType === "SessionEnd") {
            await storage.endSession(sessionId);
          }

          broadcastSSE({ eventType, sessionId, projectPath, toolName, timestamp: new Date().toISOString() });

          return new Response("{}", { headers });
        }

        // GET /sessions
        if (req.method === "GET" && path === "/sessions") {
          const project = url.searchParams.get("project") ?? undefined;
          const limit = url.searchParams.get("limit");
          const sessions = await storage.getSessions({
            projectPath: project,
            limit: limit ? parseInt(limit) : undefined,
          });
          return new Response(JSON.stringify(sessions), { headers });
        }

        // GET /sessions/:id/events
        const sessionEventsMatch = path.match(/^\/sessions\/([^/]+)\/events$/);
        if (req.method === "GET" && sessionEventsMatch) {
          const sessionId = decodeURIComponent(sessionEventsMatch[1]);
          const limit = url.searchParams.get("limit");
          const events = await storage.getSessionEvents(
            sessionId,
            limit ? parseInt(limit) : undefined
          );
          return new Response(JSON.stringify(events), { headers });
        }

        // GET /projects
        if (req.method === "GET" && path === "/projects") {
          const projects = await storage.listProjects();
          return new Response(JSON.stringify(projects), { headers });
        }

        // GET /events/recent
        if (req.method === "GET" && path === "/events/recent") {
          const limit = url.searchParams.get("limit");
          const events = await storage.getRecentEvents(limit ? parseInt(limit) : 50);
          return new Response(JSON.stringify(events), { headers });
        }

        // GET /events/search
        if (req.method === "GET" && path === "/events/search") {
          const query = url.searchParams.get("q") ?? "";
          const limit = url.searchParams.get("limit");
          const events = await storage.searchEvents(query, limit ? parseInt(limit) : 50);
          return new Response(JSON.stringify(events), { headers });
        }

        // GET /events/live (SSE)
        if (req.method === "GET" && path === "/events/live") {
          const stream = new ReadableStream({
            start(controller) {
              const client: SSEClient = { controller };
              sseClients.add(client);
              controller.enqueue("data: {\"connected\":true}\n\n");
              req.signal.addEventListener("abort", () => {
                sseClients.delete(client);
              });
            },
          });
          return new Response(stream, {
            headers: {
              "Content-Type": "text/event-stream",
              "Cache-Control": "no-cache",
              Connection: "keep-alive",
              "Access-Control-Allow-Origin": "*",
            },
          });
        }

        // GET /health
        if (req.method === "GET" && path === "/health") {
          return new Response(JSON.stringify({ status: "ok", clients: sseClients.size }), { headers });
        }

        return new Response(JSON.stringify({ error: "not found" }), { status: 404, headers });
      } catch (err: any) {
        console.error("Server error:", err);
        return new Response(
          JSON.stringify({ error: err.message }),
          { status: 500, headers }
        );
      }
    },
  });

  return server;
}
