import React, { useState } from "react";
import { Box, Text, useInput } from "ink";
import type { HookEvent } from "../types.js";

interface Props {
  event: HookEvent;
}

export function EventDetail({ event }: Props) {
  const json = JSON.stringify(event.payload, null, 2);
  const lines = json.split("\n");
  const [scroll, setScroll] = useState(0);

  const visibleHeight = (process.stdout.rows || 24) - 8;

  useInput((_input, key) => {
    if (key.upArrow) setScroll((s) => Math.max(0, s - 1));
    if (key.downArrow) setScroll((s) => Math.min(lines.length - visibleHeight, s + 1));
  });

  const visible = lines.slice(scroll, scroll + visibleHeight);

  return (
    <Box flexDirection="column">
      <Box paddingX={1} flexDirection="column">
        <Text bold color="cyan">{event.eventType}</Text>
        <Text dimColor>
          Session: {event.sessionId.slice(0, 16)} | Tool: {event.toolName ?? "—"} | {new Date(event.createdAt).toLocaleString()}
        </Text>
      </Box>
      <Box paddingX={1} flexDirection="column" borderStyle="single">
        {visible.map((line, i) => (
          <Text key={i}>{line}</Text>
        ))}
      </Box>
      <Box paddingX={1}>
        <Text dimColor>
          Lines {scroll + 1}-{Math.min(scroll + visibleHeight, lines.length)} of {lines.length} | arrows:scroll esc:back
        </Text>
      </Box>
    </Box>
  );
}
