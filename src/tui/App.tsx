import React, { useState } from "react";
import { render, Box, Text, useInput, useApp } from "ink";
import { SessionList } from "./SessionList.js";
import { EventList } from "./EventList.js";
import { EventDetail } from "./EventDetail.js";
import { LiveView } from "./LiveView.js";
import { DataProvider } from "./data-provider.js";
import type { StorageAdapter } from "../storage/types.js";
import type { Session, HookEvent } from "../types.js";

type View = "sessions" | "events" | "detail" | "live";

const TABS = ["sessions", "live"] as const;

const BANNER = `  ██████╗ ██╗       █████╗  ██╗   ██╗ ██████╗  ███████╗
 ██╔════╝ ██║      ██╔══██╗ ██║   ██║ ██╔══██╗ ██╔════╝
 ██║      ██║      ███████║ ██║   ██║ ██║  ██║ █████╗
 ██║      ██║      ██╔══██║ ██║   ██║ ██║  ██║ ██╔══╝
 ╚██████╗ ███████╗ ██║  ██║ ╚██████╔╝ ██████╔╝ ███████╗
  ╚═════╝ ╚══════╝ ╚═╝  ╚═╝  ╚═════╝  ╚═════╝  ╚══════╝
 ███╗   ███╗  ██████╗  ███╗   ██╗ ██╗ ████████╗  ██████╗  ██████╗
 ████╗ ████║ ██╔═══██╗ ████╗  ██║ ██║ ╚══██╔══╝ ██╔═══██╗ ██╔══██╗
 ██╔████╔██║ ██║   ██║ ██╔██╗ ██║ ██║    ██║    ██║   ██║ ██████╔╝
 ██║╚██╔╝██║ ██║   ██║ ██║╚██╗██║ ██║    ██║    ██║   ██║ ██╔══██╗
 ██║ ╚═╝ ██║ ╚██████╔╝ ██║ ╚████║ ██║    ██║    ╚██████╔╝ ██║  ██║
 ╚═╝     ╚═╝  ╚═════╝  ╚═╝  ╚═══╝ ╚═╝    ╚═╝     ╚═════╝  ╚═╝  ╚═╝`;

interface AppProps {
  dataProvider: DataProvider;
  serverUrl: string;
}

function App({ dataProvider, serverUrl }: AppProps) {
  const { exit } = useApp();
  const [tab, setTab] = useState<number>(0);
  const [view, setView] = useState<View>("sessions");
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<HookEvent | null>(null);

  useInput((input, key) => {
    if (input === "q") {
      exit();
    }

    if (key.escape) {
      if (view === "detail") {
        setView("events");
        setSelectedEvent(null);
      } else if (view === "events") {
        setView("sessions");
        setSelectedSession(null);
      }
      return;
    }

    if (key.tab && (view === "sessions" || view === "live")) {
      const next = (tab + 1) % TABS.length;
      setTab(next);
      setView(TABS[next]);
    }
  });

  const banner = (
    <Box flexDirection="column" paddingX={1}>
      <Text color="cyan" bold>{BANNER}</Text>
      <Text dimColor>                                                          v0.1.0</Text>
    </Box>
  );

  const tabs = (
    <Box paddingX={1}>
      {TABS.map((name, i) => (
        <Box key={name} marginRight={2}>
          <Text bold={tab === i} color={tab === i ? "cyan" : "gray"}>
            {tab === i ? `[${name.toUpperCase()}]` : ` ${name.toUpperCase()} `}
          </Text>
        </Box>
      ))}
      <Box flexGrow={1} />
      <Text dimColor>tab:switch q:quit esc:back</Text>
    </Box>
  );

  return (
    <Box flexDirection="column" height={process.stdout.rows || 24}>
      {banner}
      {tabs}
      <Box flexGrow={1} flexDirection="column">
        {view === "sessions" && (
          <SessionList
            dataProvider={dataProvider}
            onSelect={(session) => {
              setSelectedSession(session);
              setView("events");
            }}
          />
        )}
        {view === "events" && selectedSession && (
          <EventList
            dataProvider={dataProvider}
            session={selectedSession}
            onSelect={(event) => {
              setSelectedEvent(event);
              setView("detail");
            }}
          />
        )}
        {view === "detail" && selectedEvent && (
          <EventDetail event={selectedEvent} />
        )}
        {view === "live" && <LiveView serverUrl={serverUrl} />}
      </Box>
    </Box>
  );
}

export function renderTUI({ storage, serverUrl }: { storage: StorageAdapter; serverUrl: string }) {
  const dataProvider = new DataProvider(storage);
  render(<App dataProvider={dataProvider} serverUrl={serverUrl} />);
}
