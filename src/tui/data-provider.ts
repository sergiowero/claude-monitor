import type { StorageAdapter } from "../storage/types.js";
import type { Session, HookEvent } from "../types.js";

export class DataProvider {
  constructor(private storage: StorageAdapter) {}

  async getSessions(project?: string, limit = 100): Promise<Session[]> {
    return this.storage.getSessions({ projectPath: project, limit });
  }

  async getSessionEvents(sessionId: string): Promise<HookEvent[]> {
    return this.storage.getSessionEvents(sessionId);
  }

  async listProjects(): Promise<string[]> {
    return this.storage.listProjects();
  }

  async close(): Promise<void> {
    return this.storage.close();
  }
}
