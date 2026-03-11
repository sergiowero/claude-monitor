import type { HookEvent, Session, SessionFilter } from "../types.js";

export interface StorageAdapter {
  init(): Promise<void>;
  close(): Promise<void>;
  saveEvent(event: Omit<HookEvent, "id">): Promise<void>;
  upsertSession(sessionId: string, projectPath: string): Promise<void>;
  endSession(sessionId: string): Promise<void>;
  getSessions(filter?: SessionFilter): Promise<Session[]>;
  getSessionEvents(sessionId: string, limit?: number): Promise<HookEvent[]>;
  getRecentEvents(limit?: number): Promise<HookEvent[]>;
  listProjects(): Promise<string[]>;
  searchEvents(query: string, limit?: number): Promise<HookEvent[]>;
}
