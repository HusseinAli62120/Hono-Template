import fs from "node:fs";
import path from "node:path";
import app from "../src/index.ts";
import { buildOpenApiSpec } from "../src/docs/openapi.ts";

const OUTPUT_PATH = path.resolve("openapi.json");
const IGNORED_PATHS = new Set(["/docs", "/docs/openapi.json", "/openapi.json"]);

const greenBanner = (msg: string) => `\x1b[1;97;42m ${msg} \x1b[0m`;
const redBanner = (msg: string) => `\x1b[1;97;41m ${msg} \x1b[0m`;

function normalizeHonoPath(routePath: string): string {
  return routePath.replace(/:([A-Za-z0-9_]+)/g, "{$1}");
}

function inferTag(normalizedPath: string): string {
  const segment = normalizedPath.split("/").filter(Boolean)[0];
  if (!segment) return "General";
  return segment.charAt(0).toUpperCase() + segment.slice(1);
}

function inferPathParams(normalizedPath: string) {
  const matches = [...normalizedPath.matchAll(/\{([A-Za-z0-9_]+)\}/g)];
  return matches.map((m) => ({
    name: m[1],
    in: "path",
    required: true,
    schema: { type: "string" },
  }));
}

function buildSyncedSpec() {
  const baseSpec = buildOpenApiSpec();
  const basePaths = baseSpec.paths as Record<string, Record<string, unknown>>;
  const syncedPaths: Record<string, Record<string, unknown>> = {};
  const added: string[] = [];
  const removed: string[] = [];
  const registered = new Set<string>();

  for (const route of app.routes) {
    const method = route.method.toLowerCase();
    if (method === "all" || route.path.includes("*")) continue;

    const normalized = normalizeHonoPath(route.path);
    if (IGNORED_PATHS.has(normalized)) continue;

    const key = `${method} ${normalized}`;
    if (registered.has(key)) continue;
    registered.add(key);

    if (!syncedPaths[normalized]) {
      syncedPaths[normalized] = {};
    }

    const existing = basePaths[normalized]?.[method];
    if (existing) {
      syncedPaths[normalized][method] = existing;
    } else {
      const parameters = inferPathParams(normalized);
      syncedPaths[normalized][method] = {
        tags: [inferTag(normalized)],
        summary: `${route.method.toUpperCase()} ${normalized}`,
        ...(parameters.length > 0 ? { parameters } : {}),
        responses: {
          "200": {
            description: "Success",
          },
        },
      };
      added.push(`${route.method.toUpperCase()} ${normalized}`);
    }
  }

  for (const [specPath, methods] of Object.entries(basePaths)) {
    for (const method of Object.keys(methods)) {
      if (!registered.has(`${method.toLowerCase()} ${specPath}`)) {
        removed.push(`${method.toUpperCase()} ${specPath}`);
      }
    }
  }

  const sortedPaths = Object.fromEntries(
    Object.entries(syncedPaths)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([p, methods]) => [
        p,
        Object.fromEntries(
          Object.entries(methods).sort(([a], [b]) => a.localeCompare(b)),
        ),
      ]),
  );

  return {
    spec: {
      ...baseSpec,
      paths: sortedPaths,
    },
    added,
    removed,
  };
}

const isCheckMode = process.argv.includes("--check");
const { spec, added, removed } = buildSyncedSpec();
const formatted = `${JSON.stringify(spec, null, 2)}\n`;

if (isCheckMode) {
  if (!fs.existsSync(OUTPUT_PATH)) {
    console.error(
      redBanner('openapi.json does not exist. Run "npm run openapi:generate".'),
    );
    process.exit(1);
  }

  const existing = fs.readFileSync(OUTPUT_PATH, "utf8");
  if (existing !== formatted) {
    console.error(
      redBanner(
        'openapi.json is out of date. Run "npm run openapi:generate" to update it.',
      ),
    );
    if (added.length > 0) {
      console.error("  Auto-detected routes not yet in openapi.json:");
      for (const r of added) console.error(`    + ${r}`);
    }
    if (removed.length > 0) {
      console.error("  Removed routes still in openapi.json:");
      for (const r of removed) console.error(`    - ${r}`);
    }
    process.exit(1);
  }

  console.log(greenBanner("openapi.json is up to date."));
} else {
  fs.writeFileSync(OUTPUT_PATH, formatted, "utf8");
  console.log(greenBanner("Generated openapi.json successfully."));
  if (added.length > 0) {
    console.log("  Auto-added routes (enrich details in src/docs/openapi.ts):");
    for (const r of added) console.log(`    + ${r}`);
  }
  if (removed.length > 0) {
    console.log("  Removed stale routes:");
    for (const r of removed) console.log(`    - ${r}`);
  }
}
