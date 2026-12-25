import { afterEach, beforeEach, describe, expect, it } from "vitest";
import app from "../src/index.ts";
import { createTestEnv } from "./helpers/test-env.ts";

function jsonRequest(
  path: string,
  body: unknown,
  headers?: Record<string, string>,
) {
  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

describe("Auth Endpoints", () => {
  let testCtx: ReturnType<typeof createTestEnv>;

  beforeEach(() => {
    testCtx = createTestEnv();
  });

  afterEach(() => {
    testCtx.cleanup();
  });

  describe("POST /auth/signup", () => {
    it("creates a new user and returns user info plus JWT tokens", async () => {
      const res = await app.request(
        jsonRequest("/auth/signup", {
          userName: "alice",
          password: "password123",
        }),
        undefined,
        testCtx.env,
      );

      expect(res.status).toBe(201);

      const body = (await res.json()) as {
        ok: boolean;
        data: {
          user: {
            id: string;
            userName: string;
            role: string;
            password?: string;
          };
          accessToken: string;
          refreshToken: string;
        };
      };

      expect(body.ok).toBe(true);
      expect(body.data.user.id).toBeTruthy();
      expect(body.data.user.userName).toBe("alice");
      expect(body.data.user.role).toBe("user");
      expect(body.data.user.password).toBeUndefined();
      expect(body.data.accessToken).toBeTruthy();
      expect(body.data.refreshToken).toBeTruthy();
    });

    it("returns 409 CONFLICT when username already exists", async () => {
      const payload = { userName: "alice", password: "password123" };

      const first = await app.request(
        jsonRequest("/auth/signup", payload),
        undefined,
        testCtx.env,
      );
      expect(first.status).toBe(201);

      const duplicate = await app.request(
        jsonRequest("/auth/signup", payload),
        undefined,
        testCtx.env,
      );
      expect(duplicate.status).toBe(409);

      const body = (await duplicate.json()) as {
        ok: boolean;
        error: { code: string; message: string };
      };
      expect(body.ok).toBe(false);
      expect(body.error.code).toBe("CONFLICT");
    });

    it("returns 400 VALIDATION_ERROR for invalid input", async () => {
      const res = await app.request(
        jsonRequest("/auth/signup", {
          userName: "al",
          password: "123",
        }),
        undefined,
        testCtx.env,
      );

      expect(res.status).toBe(400);

      const body = (await res.json()) as {
        ok: boolean;
        error: {
          code: string;
          details: Array<{ path?: string; message: string }>;
        };
      };
      expect(body.ok).toBe(false);
      expect(body.error.code).toBe("VALIDATION_ERROR");
      expect(body.error.details.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe("POST /auth/login", () => {
    beforeEach(async () => {
      await app.request(
        jsonRequest("/auth/signup", {
          userName: "alice",
          password: "password123",
        }),
        undefined,
        testCtx.env,
      );
    });

    it("returns 200 with user and tokens for valid credentials", async () => {
      const res = await app.request(
        jsonRequest("/auth/login", {
          userName: "alice",
          password: "password123",
        }),
        undefined,
        testCtx.env,
      );

      expect(res.status).toBe(200);

      const body = (await res.json()) as {
        ok: boolean;
        data: {
          user: {
            id: string;
            userName: string;
            role: string;
            password?: string;
          };
          accessToken: string;
          refreshToken: string;
        };
      };

      expect(body.ok).toBe(true);
      expect(body.data.user.userName).toBe("alice");
      expect(body.data.user.password).toBeUndefined();
      expect(body.data.accessToken).toBeTruthy();
      expect(body.data.refreshToken).toBeTruthy();
    });

    it("returns 401 UNAUTHORIZED for wrong password", async () => {
      const res = await app.request(
        jsonRequest("/auth/login", {
          userName: "alice",
          password: "wrong-password",
        }),
        undefined,
        testCtx.env,
      );

      expect(res.status).toBe(401);

      const body = (await res.json()) as {
        ok: boolean;
        error: { code: string; message: string };
      };
      expect(body.ok).toBe(false);
      expect(body.error.code).toBe("UNAUTHORIZED");
    });

    it("returns 401 UNAUTHORIZED for non-existent user", async () => {
      const res = await app.request(
        jsonRequest("/auth/login", {
          userName: "nobody",
          password: "password123",
        }),
        undefined,
        testCtx.env,
      );

      expect(res.status).toBe(401);

      const body = (await res.json()) as {
        ok: boolean;
        error: { code: string };
      };
      expect(body.ok).toBe(false);
      expect(body.error.code).toBe("UNAUTHORIZED");
    });

    it("returns 400 VALIDATION_ERROR for malformed payload", async () => {
      const res = await app.request(
        jsonRequest("/auth/login", { userName: "" }),
        undefined,
        testCtx.env,
      );

      expect(res.status).toBe(400);

      const body = (await res.json()) as {
        ok: boolean;
        error: { code: string };
      };
      expect(body.ok).toBe(false);
      expect(body.error.code).toBe("VALIDATION_ERROR");
    });
  });

  describe("GET /auth/me", () => {
    it("returns 200 with JWT payload for a valid Bearer token", async () => {
      const signupRes = await app.request(
        jsonRequest("/auth/signup", {
          userName: "alice",
          password: "password123",
        }),
        undefined,
        testCtx.env,
      );
      const signupBody = (await signupRes.json()) as {
        data: { user: { id: string }; accessToken: string };
      };

      const res = await app.request(
        "/auth/me",
        {
          headers: {
            Authorization: `Bearer ${signupBody.data.accessToken}`,
          },
        },
        testCtx.env,
      );

      expect(res.status).toBe(200);

      const body = (await res.json()) as {
        ok: boolean;
        data: { sub: string; iat: number; exp: number };
      };
      expect(body.ok).toBe(true);
      expect(body.data.sub).toBe(signupBody.data.user.id);
      expect(body.data.exp).toBeGreaterThan(body.data.iat);
    });

    it("returns 401 UNAUTHORIZED when Authorization header is missing", async () => {
      const res = await app.request("/auth/me", {}, testCtx.env);
      expect(res.status).toBe(401);

      const body = (await res.json()) as {
        ok: boolean;
        error: { code: string };
      };
      expect(body.ok).toBe(false);
      expect(body.error.code).toBe("UNAUTHORIZED");
    });

    it("returns 401 UNAUTHORIZED when token is invalid", async () => {
      const res = await app.request(
        "/auth/me",
        {
          headers: {
            Authorization: "Bearer invalid.jwt.token",
          },
        },
        testCtx.env,
      );

      expect(res.status).toBe(401);

      const body = (await res.json()) as {
        ok: boolean;
        error: { code: string };
      };
      expect(body.ok).toBe(false);
      expect(body.error.code).toBe("UNAUTHORIZED");
    });

    it("returns 401 UNAUTHORIZED when a refresh token is used instead of an access token", async () => {
      const signupRes = await app.request(
        jsonRequest("/auth/signup", {
          userName: "alice",
          password: "password123",
        }),
        undefined,
        testCtx.env,
      );
      const signupBody = (await signupRes.json()) as {
        data: { refreshToken: string };
      };

      const res = await app.request(
        "/auth/me",
        {
          headers: {
            Authorization: `Bearer ${signupBody.data.refreshToken}`,
          },
        },
        testCtx.env,
      );

      expect(res.status).toBe(401);

      const body = (await res.json()) as {
        ok: boolean;
        error: { code: string };
      };
      expect(body.ok).toBe(false);
      expect(body.error.code).toBe("UNAUTHORIZED");
    });
  });

  describe("POST /auth/refresh", () => {
    it("returns 200 with a fresh token pair for a valid refresh token", async () => {
      const signupRes = await app.request(
        jsonRequest("/auth/signup", {
          userName: "alice",
          password: "password123",
        }),
        undefined,
        testCtx.env,
      );
      const signupBody = (await signupRes.json()) as {
        data: { user: { id: string }; refreshToken: string };
      };

      const res = await app.request(
        jsonRequest("/auth/refresh", {
          refreshToken: signupBody.data.refreshToken,
        }),
        undefined,
        testCtx.env,
      );

      expect(res.status).toBe(200);

      const body = (await res.json()) as {
        ok: boolean;
        data: { accessToken: string; refreshToken: string };
      };
      expect(body.ok).toBe(true);
      expect(body.data.accessToken).toBeTruthy();
      expect(body.data.refreshToken).toBeTruthy();

      // Verify the newly issued access token works on GET /auth/me
      const meRes = await app.request(
        "/auth/me",
        {
          headers: {
            Authorization: `Bearer ${body.data.accessToken}`,
          },
        },
        testCtx.env,
      );
      expect(meRes.status).toBe(200);
      const meBody = (await meRes.json()) as { data: { sub: string } };
      expect(meBody.data.sub).toBe(signupBody.data.user.id);
    });

    it("returns 401 UNAUTHORIZED when an access token is sent as a refresh token", async () => {
      const signupRes = await app.request(
        jsonRequest("/auth/signup", {
          userName: "alice",
          password: "password123",
        }),
        undefined,
        testCtx.env,
      );
      const signupBody = (await signupRes.json()) as {
        data: { accessToken: string };
      };

      const res = await app.request(
        jsonRequest("/auth/refresh", {
          refreshToken: signupBody.data.accessToken,
        }),
        undefined,
        testCtx.env,
      );

      expect(res.status).toBe(401);
      const body = (await res.json()) as {
        ok: boolean;
        error: { code: string };
      };
      expect(body.ok).toBe(false);
      expect(body.error.code).toBe("UNAUTHORIZED");
    });

    it("returns 401 UNAUTHORIZED for an invalid refresh token", async () => {
      const res = await app.request(
        jsonRequest("/auth/refresh", {
          refreshToken: "invalid.refresh.token",
        }),
        undefined,
        testCtx.env,
      );

      expect(res.status).toBe(401);
      const body = (await res.json()) as {
        ok: boolean;
        error: { code: string };
      };
      expect(body.ok).toBe(false);
      expect(body.error.code).toBe("UNAUTHORIZED");
    });

    it("returns 400 VALIDATION_ERROR when refreshToken is missing", async () => {
      const res = await app.request(
        jsonRequest("/auth/refresh", {}),
        undefined,
        testCtx.env,
      );

      expect(res.status).toBe(400);
      const body = (await res.json()) as {
        ok: boolean;
        error: { code: string };
      };
      expect(body.ok).toBe(false);
      expect(body.error.code).toBe("VALIDATION_ERROR");
    });
  });
});
