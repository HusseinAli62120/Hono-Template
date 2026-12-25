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

  it("sets CORS headers for allowed origins and omits them for disallowed origins", async () => {
    const allowedRes = await app.request(
      "/health",
      { headers: { Origin: "http://localhost:5173" } },
      testCtx.env,
    );
    expect(allowedRes.headers.get("Access-Control-Allow-Origin")).toBe(
      "http://localhost:5173",
    );
    expect(allowedRes.headers.get("Access-Control-Allow-Credentials")).toBe(
      "true",
    );

    const blockedRes = await app.request(
      "/health",
      { headers: { Origin: "https://evil.example.com" } },
      testCtx.env,
    );
    expect(blockedRes.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  it("handles OPTIONS preflight requests for allowed origins", async () => {
    const res = await app.request(
      "/auth/login",
      {
        method: "OPTIONS",
        headers: {
          Origin: "http://localhost:5173",
          "Access-Control-Request-Method": "POST",
          "Access-Control-Request-Headers": "Content-Type, Authorization",
        },
      },
      testCtx.env,
    );

    expect(res.status).toBe(204);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe(
      "http://localhost:5173",
    );
  });
});
