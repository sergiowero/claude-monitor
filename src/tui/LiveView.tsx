import React, { useState, useEffect, useRef } from "react";
import { Box, Text } from "ink";

interface LiveEvent {
  eventType: string;
  sessionId: string;
  projectPath: string;
  toolName?: string;
  timestamp: string;
}

const EVENT_COLORS: Record<string, string> = {
  PreToolUse: "yellow",
  PostToolUse: "green",
  Stop: "red",
  SubagentStop: "red",
  SessionStart: "cyan",
  SessionEnd: "magenta",
  UserPromptSubmit: "blue",
  PreCompact: "gray",
  Notification: "white",
};

interface Props {
  serverUrl?: string;
}

export function LiveView({ serverUrl }: Props) {
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const eventsRef = useRef(events);
  eventsRef.current = events;

  useEffect(() => {
    if (!serverUrl) return;

    let aborted = false;

    async function connect() {
      try {
        const response = await fetch(`${serverUrl}/events/live`);
        if (!response.body) {
          setError("No SSE stream available");
          return;
        }
        setConnected(true);
        setError(null);

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (!aborted) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.connected) continue;
                const maxEvents = (process.stdout.rows || 24) - 18;
                setEvents((prev) => [...prev.slice(-maxEvents), data]);
              } catch {}
            }
          }
        }
      } catch (e: any) {
        if (!aborted) {
          setError(`Connection failed: ${e.message}`);
          setConnected(false);
        }
      }
    }

    connect();
    return () => { aborted = true; };
  }, [serverUrl]);

  if (!serverUrl) {
    return (
      <Box flexDirection="column" padding={1}>
        <Text color="yellow">Live view requires the server running:</Text>
        <Text dimColor>  agent-monitor serve</Text>
      </Box>
    );
  }

  const visibleHeight = (process.stdout.rows || 24) - 18;
  const visible = events.slice(-visibleHeight);

  return (
    <Box flexDirection="column">
      <Box paddingX={1}>
        <Text dimColor>
          {connected ? "Connected" : error ?? "Connecting..."} | {events.length} events received
        </Text>
      </Box>
      {visible.length === 0 && (
        <Box padding={1}>
          <Text dimColor>Waiting for events... Use Claude Code with the plugin loaded to generate activity.</Text>
        </Box>
      )}
      {visible.map((e, i) => {
        const time = new Date(e.timestamp).toLocaleTimeString();
        const color = EVENT_COLORS[e.eventType] ?? "white";
        const projectName = e.projectPath.split("/").pop() || e.projectPath;
        return (
          <Box key={i} paddingX={1}>
            <Text dimColor>{time} </Text>
            <Text color={color}>{e.eventType.padEnd(18)}</Text>
            <Text> {e.toolName ? `[${e.toolName}]` : ""} </Text>
            <Text dimColor>{projectName}</Text>
          </Box>
        );
      })}
    </Box>
  );
}
