import { afterEach, beforeEach, describe, expect, it } from "vitest";
import app from "../src/index.ts";
import { createTestEnv } from "./helpers/test-env.ts";

describe("Health & Core Routes", () => {
  let testCtx: ReturnType<typeof createTestEnv>;

  beforeEach(() => {
    testCtx = createTestEnv();
  });

  afterEach(() => {
    testCtx.cleanup();
  });

  it("GET /health returns 200 with healthy status and environment", async () => {
    const res = await app.request("/health", {}, testCtx.env);
    expect(res.status).toBe(200);

    const body = (await res.json()) as {
      ok: boolean;
      status: string;
      env: string;
      timestamp: string;
    };

    expect(body.ok).toBe(true);
    expect(body.status).toBe("healthy");
    expect(body.env).toBe("development");
    expect(Date.parse(body.timestamp)).not.toBeNaN();
  });

  it("GET / returns API metadata", async () => {
    const res = await app.request("/", {}, testCtx.env);
    expect(res.status).toBe(200);

    const body = (await res.json()) as {
      ok: boolean;
      message: string;
      env: string;
    };

    expect(body).toEqual({
      ok: true,
      message: "Hono API Template",
      env: "development",
    });
  });

  it("returns 404 with standardized error envelope for unknown routes", async () => {
    const res = await app.request("/does-not-exist", {}, testCtx.env);
    expect(res.status).toBe(404);

    const body = (await res.json()) as {
      ok: boolean;
      error: { code: string; message: string };
    };

    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("NOT_FOUND");
  });
});
