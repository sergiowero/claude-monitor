import React, { useState, useEffect } from "react";
import { Box, Text, useInput } from "ink";
import type { Session } from "../types.js";

interface Props {
  serverUrl: string;
  onSelect: (session: Session) => void;
}

export function SessionList({ serverUrl, onSelect }: Props) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [cursor, setCursor] = useState(0);
  const [projects, setProjects] = useState<string[]>([]);
  const [projectIdx, setProjectIdx] = useState(-1); // -1 = all
  const [error, setError] = useState<string | null>(null);

  const currentProject = projectIdx >= 0 ? projects[projectIdx] : undefined;

  useEffect(() => {
    fetch(`${serverUrl}/projects`)
      .then((r) => r.json())
      .then((p: string[]) => setProjects(p))
      .catch(() => {});
  }, [serverUrl]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (currentProject) params.set("project", currentProject);
    params.set("limit", "100");

    fetch(`${serverUrl}/sessions?${params}`)
      .then((r) => r.json())
      .then((s: Session[]) => {
        setSessions(s);
        setCursor(0);
        setError(null);
      })
      .catch((e) => setError(`Cannot connect to server: ${e.message}`));
  }, [serverUrl, currentProject]);

  useInput((input, key) => {
    if (key.upArrow) setCursor((c) => Math.max(0, c - 1));
    if (key.downArrow) setCursor((c) => Math.min(sessions.length - 1, c + 1));
    if (key.return && sessions[cursor]) onSelect(sessions[cursor]);
    if (input === "p") {
      setProjectIdx((i) => (i + 1 > projects.length - 1 ? -1 : i + 1));
    }
  });

  if (error) {
    return (
      <Box flexDirection="column" padding={1}>
        <Text color="red">{error}</Text>
        <Text dimColor>Make sure the server is running: agent-monitor serve</Text>
      </Box>
    );
  }

  if (sessions.length === 0) {
    return (
      <Box padding={1}>
        <Text dimColor>No sessions found. Hook events will appear here once the server receives them.</Text>
      </Box>
    );
  }

  const visibleHeight = (process.stdout.rows || 24) - 6;
  const start = Math.max(0, cursor - visibleHeight + 1);
  const visible = sessions.slice(start, start + visibleHeight);

  return (
    <Box flexDirection="column">
      <Box paddingX={1}>
        <Text dimColor>
          Project: {currentProject ?? "ALL"} (p:cycle) | {sessions.length} sessions | enter:select
        </Text>
      </Box>
      {visible.map((s, i) => {
        const idx = start + i;
        const selected = idx === cursor;
        const projectName = s.projectPath.split("/").pop() || s.projectPath;
        const time = new Date(s.startedAt).toLocaleString();
        return (
          <Box key={s.sessionId} paddingX={1}>
            <Text color={selected ? "cyan" : undefined} bold={selected}>
              {selected ? ">" : " "} {s.sessionId.slice(0, 12)}  {projectName.padEnd(20)}  {String(s.eventCount).padStart(4)} events  {time}
              {s.endedAt ? "" : " (active)"}
            </Text>
          </Box>
        );
      })}
    </Box>
  );
}
