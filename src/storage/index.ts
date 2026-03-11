import type { StorageAdapter } from "./types.js";
import { SQLiteAdapter } from "./sqlite-adapter.js";

export function createStorage(type: "sqlite", dbPath: string): StorageAdapter {
  switch (type) {
    case "sqlite":
      return new SQLiteAdapter(dbPath);
    default:
      throw new Error(`Unknown storage type: ${type}`);
  }
}

export type { StorageAdapter } from "./types.js";
