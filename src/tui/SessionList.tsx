import React, { useState, useEffect } from "react";
import { Box, Text, useInput } from "ink";
import type { DataProvider } from "./data-provider.js";
import type { Session } from "../types.js";

interface Props {
  dataProvider: DataProvider;
  onSelect: (session: Session) => void;
}

export function SessionList({ dataProvider, onSelect }: Props) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [cursor, setCursor] = useState(0);
  const [projects, setProjects] = useState<string[]>([]);
  const [projectIdx, setProjectIdx] = useState(-1); // -1 = all

  const currentProject = projectIdx >= 0 ? projects[projectIdx] : undefined;

  useEffect(() => {
    dataProvider.listProjects().then((p) => setProjects(p)).catch(() => {});
  }, [dataProvider]);

  useEffect(() => {
    dataProvider
      .getSessions(currentProject, 100)
      .then((s) => {
        setSessions(s);
        setCursor(0);
      })
      .catch(() => {});
  }, [dataProvider, currentProject]);

  useInput((input, key) => {
    if (key.upArrow) setCursor((c) => Math.max(0, c - 1));
    if (key.downArrow) setCursor((c) => Math.min(sessions.length - 1, c + 1));
    if (key.return && sessions[cursor]) onSelect(sessions[cursor]);
    if (input === "p") {
      setProjectIdx((i) => (i + 1 > projects.length - 1 ? -1 : i + 1));
    }
  });

  if (sessions.length === 0) {
    return (
      <Box padding={1}>
        <Text dimColor>No sessions found. Hook events will appear here once captured.</Text>
      </Box>
    );
  }

  const visibleHeight = (process.stdout.rows || 24) - 18;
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
