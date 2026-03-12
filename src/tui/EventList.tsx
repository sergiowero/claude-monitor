import React, { useState, useEffect } from "react";
import { Box, Text, useInput } from "ink";
import type { DataProvider } from "./data-provider.js";
import type { Session, HookEvent } from "../types.js";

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
  dataProvider: DataProvider;
  session: Session;
  onSelect: (event: HookEvent) => void;
}

export function EventList({ dataProvider, session, onSelect }: Props) {
  const [events, setEvents] = useState<HookEvent[]>([]);
  const [cursor, setCursor] = useState(0);

  useEffect(() => {
    dataProvider
      .getSessionEvents(session.sessionId)
      .then((e) => setEvents(e))
      .catch(() => {});
  }, [dataProvider, session.sessionId]);

  useInput((input, key) => {
    if (key.upArrow) setCursor((c) => Math.max(0, c - 1));
    if (key.downArrow) setCursor((c) => Math.min(events.length - 1, c + 1));
    if (key.return && events[cursor]) onSelect(events[cursor]);
  });

  if (events.length === 0) {
    return (
      <Box padding={1}>
        <Text dimColor>No events for this session.</Text>
      </Box>
    );
  }

  const visibleHeight = (process.stdout.rows || 24) - 18;
  const start = Math.max(0, cursor - visibleHeight + 1);
  const visible = events.slice(start, start + visibleHeight);

  return (
    <Box flexDirection="column">
      <Box paddingX={1}>
        <Text dimColor>
          Session: {session.sessionId.slice(0, 16)} | {events.length} events | enter:detail esc:back
        </Text>
      </Box>
      {visible.map((e, i) => {
        const idx = start + i;
        const selected = idx === cursor;
        const time = new Date(e.createdAt).toLocaleTimeString();
        const color = EVENT_COLORS[e.eventType] ?? "white";
        const preview = e.toolName ? `[${e.toolName}]` : "";
        return (
          <Box key={e.id ?? idx} paddingX={1}>
            <Text color={selected ? "cyan" : undefined} bold={selected}>
              {selected ? ">" : " "} {time}
            </Text>
            <Text color={color}> {e.eventType.padEnd(18)}</Text>
            <Text> {preview}</Text>
          </Box>
        );
      })}
    </Box>
  );
}
