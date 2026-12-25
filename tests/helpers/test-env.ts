import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

function createD1Shim(sqlite: DatabaseSync): D1Database {
  const createStatement = (query: string, params: unknown[] = []) => {
    const stmt = {
      bind(...values: unknown[]) {
        return createStatement(query, values);
      },
      async all<T = Record<string, unknown>>() {
        const prepared = sqlite.prepare(query);
        const results = prepared.all(...(params as never[])) as T[];
        return {
          results,
          success: true,
          meta: {
            duration: 0,
            size_after: 0,
            rows_read: results.length,
            rows_written: 0,
            last_row_id: 0,
            changed_db: false,
            changes: 0,
          },
        };
      },
      async first<T = Record<string, unknown>>(colName?: string) {
        const prepared = sqlite.prepare(query);
        const row = prepared.get(...(params as never[])) as
          Record<string, unknown> | undefined;
        if (!row) return null;
        return (colName ? row[colName] : row) as T;
      },
      async raw<T = unknown[]>(options?: { columnNames?: boolean }) {
        const prepared = sqlite.prepare(query);
        const rows = prepared.all(...(params as never[])) as Record<
          string,
          unknown
        >[];
        if (rows.length === 0) return [] as T[];
        const cols = Object.keys(rows[0]);
        const values = rows.map((row) => cols.map((col) => row[col]));
        if (options?.columnNames) {
          return [cols, ...values] as T[];
        }
        return values as T[];
      },
      async run() {
        const prepared = sqlite.prepare(query);
        const info = prepared.run(...(params as never[]));
        return {
          results: [],
          success: true,
          meta: {
            duration: 0,
            size_after: 0,
            rows_read: 0,
            rows_written: Number(info.changes),
            last_row_id: Number(info.lastInsertRowid),
            changed_db: Number(info.changes) > 0,
            changes: Number(info.changes),
          },
        };
      },
    };

    return stmt;
  };

  return {
    prepare(query: string) {
      return createStatement(query);
    },
    async batch(statements: ReturnType<typeof createStatement>[]) {
      const results = [];
      for (const s of statements) {
        results.push(await s.all());
      }
      return results;
    },
    async exec(query: string) {
      sqlite.exec(query);
      return { count: 1, duration: 0 };
    },
    withSession() {
      throw new Error("withSession not implemented in test shim");
    },
    async dump() {
      throw new Error("dump not implemented in test shim");
    },
  } as unknown as D1Database;
}

function applyMigrations(sqlite: DatabaseSync) {
  const migrationsDir = path.resolve("migrations");
  if (!fs.existsSync(migrationsDir)) return;

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const sqlText = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    const statements = sqlText
      .split("--> statement-breakpoint")
      .map((s) => s.trim())
      .filter(Boolean);

    for (const statement of statements) {
      sqlite.exec(statement);
    }
  }
}

export function createTestEnv() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.function("uuid", () => crypto.randomUUID());
  applyMigrations(sqlite);

  const env: Env = {
    APP_ENV: "development",
    CORS_ORIGIN: "http://localhost:5173,http://localhost:3000",
    ACCESS_TOKEN_SECRET: "test-access-token-secret-for-vitest",
    REFRESH_TOKEN_SECRET: "test-refresh-token-secret-for-vitest",
    DB: createD1Shim(sqlite),
  };

  return {
    env,
    cleanup: () => sqlite.close(),
  };
}
