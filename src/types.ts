export interface HookEvent {
  id?: number;
  sessionId: string;
  projectPath: string;
  eventType: string;
  toolName?: string;
  payload: Record<string, any>;
  createdAt: Date;
}

export interface Session {
  sessionId: string;
  projectPath: string;
  startedAt: Date;
  endedAt?: Date;
  eventCount: number;
}

export interface SessionFilter {
  projectPath?: string;
  limit?: number;
  since?: Date;
}
