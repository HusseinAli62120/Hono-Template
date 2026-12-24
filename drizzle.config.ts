import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { defineConfig } from "drizzle-kit";

function findLocalD1Sqlite(dir: string): string | undefined {
  if (!fs.existsSync(dir)) return undefined;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findLocalD1Sqlite(fullPath);
      if (found) return found;
    } else if (
      entry.isFile() &&
      entry.name.endsWith(".sqlite") &&
      entry.name !== "metadata.sqlite"
    ) {
      return fullPath;
    }
  }

  return undefined;
}

const localDbPath = findLocalD1Sqlite(
  path.resolve(".cloudflare", "state", "v3", "d1"),
);

export default defineConfig({
  dialect: "sqlite",
  schema: "./src/db/schema.ts",
  out: "./migrations",
  ...(localDbPath
    ? { dbCredentials: { url: pathToFileURL(localDbPath).href } }
    : {}),
});
