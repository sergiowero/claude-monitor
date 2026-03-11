import { Database } from "bun:sqlite";
import type { StorageAdapter } from "./types.js";
import type { HookEvent, Session, SessionFilter } from "../types.js";

export class SQLiteAdapter implements StorageAdapter {
  private db: Database;

  constructor(dbPath: string) {
    this.db = new Database(dbPath, { create: true });
    this.db.exec("PRAGMA journal_mode = WAL");
    this.db.exec("PRAGMA busy_timeout = 5000");
  }

  async init(): Promise<void> {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS sessions (
        session_id TEXT PRIMARY KEY,
        project_path TEXT NOT NULL,
        started_at TEXT NOT NULL DEFAULT (datetime('now')),
        ended_at TEXT
      )
    `);

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        project_path TEXT NOT NULL,
        event_type TEXT NOT NULL,
        tool_name TEXT,
        payload TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);

    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_events_session ON events(session_id)`);
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_events_type ON events(event_type)`);
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_events_created ON events(created_at)`);
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_sessions_project ON sessions(project_path)`);
  }

  async close(): Promise<void> {
    this.db.close();
  }

  async saveEvent(event: Omit<HookEvent, "id">): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT INTO events (session_id, project_path, event_type, tool_name, payload, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      event.sessionId,
      event.projectPath,
      event.eventType,
      event.toolName ?? null,
      JSON.stringify(event.payload),
      event.createdAt.toISOString()
    );
  }

  async upsertSession(sessionId: string, projectPath: string): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT INTO sessions (session_id, project_path, started_at)
      VALUES (?, ?, datetime('now'))
      ON CONFLICT(session_id) DO UPDATE SET project_path = excluded.project_path
    `);
    stmt.run(sessionId, projectPath);
  }

  async endSession(sessionId: string): Promise<void> {
    const stmt = this.db.prepare(`
      UPDATE sessions SET ended_at = datetime('now') WHERE session_id = ?
    `);
    stmt.run(sessionId);
  }

  async getSessions(filter?: SessionFilter): Promise<Session[]> {
    let query = `
      SELECT s.session_id, s.project_path, s.started_at, s.ended_at,
             COUNT(e.id) as event_count
      FROM sessions s
      LEFT JOIN events e ON s.session_id = e.session_id
    `;
    const params: any[] = [];
    const conditions: string[] = [];

    if (filter?.projectPath) {
      conditions.push("s.project_path = ?");
      params.push(filter.projectPath);
    }
    if (filter?.since) {
      conditions.push("s.started_at >= ?");
      params.push(filter.since.toISOString());
    }

    if (conditions.length > 0) {
      query += " WHERE " + conditions.join(" AND ");
    }

    query += " GROUP BY s.session_id ORDER BY s.started_at DESC";

    if (filter?.limit) {
      query += " LIMIT ?";
      params.push(filter.limit);
    }

    const rows = this.db.prepare(query).all(...params) as any[];
    return rows.map(toSession);
  }

  async getSessionEvents(sessionId: string, limit?: number): Promise<HookEvent[]> {
    let query = `SELECT * FROM events WHERE session_id = ? ORDER BY created_at ASC`;
    const params: any[] = [sessionId];
    if (limit) {
      query += " LIMIT ?";
      params.push(limit);
    }
    const rows = this.db.prepare(query).all(...params) as any[];
    return rows.map(toEvent);
  }

  async getRecentEvents(limit: number = 50): Promise<HookEvent[]> {
    const rows = this.db.prepare(
      `SELECT * FROM events ORDER BY created_at DESC LIMIT ?`
    ).all(limit) as any[];
    return rows.map(toEvent);
  }

  async listProjects(): Promise<string[]> {
    const rows = this.db.prepare(
      `SELECT DISTINCT project_path FROM sessions ORDER BY project_path`
    ).all() as any[];
    return rows.map((r) => r.project_path);
  }

  async searchEvents(query: string, limit: number = 50): Promise<HookEvent[]> {
    const rows = this.db.prepare(
      `SELECT * FROM events WHERE payload LIKE ? OR event_type LIKE ? OR tool_name LIKE ? ORDER BY created_at DESC LIMIT ?`
    ).all(`%${query}%`, `%${query}%`, `%${query}%`, limit) as any[];
    return rows.map(toEvent);
  }
}

function toSession(row: any): Session {
  return {
    sessionId: row.session_id,
    projectPath: row.project_path,
    startedAt: new Date(row.started_at),
    endedAt: row.ended_at ? new Date(row.ended_at) : undefined,
    eventCount: row.event_count,
  };
}

function toEvent(row: any): HookEvent {
  return {
    id: row.id,
    sessionId: row.session_id,
    projectPath: row.project_path,
    eventType: row.event_type,
    toolName: row.tool_name ?? undefined,
    payload: JSON.parse(row.payload),
    createdAt: new Date(row.created_at),
  };
}
