import { z } from "zod";
import { authSchema, refreshSchema } from "../schemas/auth.schema.ts";
import { createItemSchema } from "../schemas/items.schema.ts";

function zodToOpenApiSchema(schema: z.ZodType) {
  const jsonSchema = z.toJSONSchema(schema, { target: "openapi-3.0" });
  const { $schema: _ignored, ...rest } = jsonSchema as Record<string, unknown>;
  return rest;
}

const errorResponseRef = {
  description: "Error response",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ErrorResponse" },
    },
  },
};

export function buildOpenApiSpec() {
  const paths: Record<string, unknown> = {
    "/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Log in a user",
        description:
          "Authenticates a user with username and password and returns JWT access and refresh tokens.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/AuthInput" },
            },
          },
        },
        responses: {
          "200": {
            description: "Login successful",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AuthSuccessResponse" },
              },
            },
          },
          "400": errorResponseRef,
          "401": errorResponseRef,
        },
      },
    },
    "/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Get current token payload",
        description:
          "Returns the decoded JWT payload for the authenticated Bearer token.",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Authenticated JWT payload",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        sub: { type: "string", format: "uuid" },
                        iat: { type: "integer" },
                        exp: { type: "integer" },
                      },
                      required: ["sub", "iat", "exp"],
                    },
                  },
                  required: ["ok", "data"],
                },
              },
            },
          },
          "401": errorResponseRef,
        },
      },
    },
    "/auth/refresh": {
      post: {
        tags: ["Auth"],
        summary: "Refresh access and refresh tokens",
        description:
          "Verifies a valid refresh token and issues a new pair of access and refresh tokens.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/RefreshInput" },
            },
          },
        },
        responses: {
          "200": {
            description: "Tokens refreshed",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        accessToken: { type: "string" },
                        refreshToken: { type: "string" },
                      },
                      required: ["accessToken", "refreshToken"],
                    },
                  },
                  required: ["ok", "data"],
                },
              },
            },
          },
          "400": errorResponseRef,
          "401": errorResponseRef,
        },
      },
    },
    "/auth/signup": {
      post: {
        tags: ["Auth"],
        summary: "Register a new user",
        description:
          "Creates a new user account and returns the user profile with JWT tokens.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/AuthInput" },
            },
          },
        },
        responses: {
          "201": {
            description: "User created",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AuthSuccessResponse" },
              },
            },
          },
          "400": errorResponseRef,
          "409": errorResponseRef,
        },
      },
    },
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Health check",
        description:
          "Returns service health status, environment, and timestamp.",
        responses: {
          "200": {
            description: "Service is healthy",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean", example: true },
                    status: { type: "string", example: "healthy" },
                    env: { type: "string", example: "development" },
                    timestamp: { type: "string", format: "date-time" },
                  },
                  required: ["ok", "status", "env", "timestamp"],
                },
              },
            },
          },
        },
      },
    },
    "/items": {
      get: {
        tags: ["Items"],
        summary: "List items",
        responses: {
          "200": {
            description: "List of items",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean", example: true },
                    data: { type: "array", items: { type: "object" } },
                  },
                  required: ["ok", "data"],
                },
              },
            },
          },
        },
      },
      post: {
        tags: ["Items"],
        summary: "Create an item",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateItemInput" },
            },
          },
        },
        responses: {
          "201": {
            description: "Item created",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean", example: true },
                    data: { type: "object" },
                  },
                  required: ["ok", "data"],
                },
              },
            },
          },
          "400": errorResponseRef,
        },
      },
    },
    "/items/{id}": {
      get: {
        tags: ["Items"],
        summary: "Get item by ID",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", minLength: 1 },
          },
        ],
        responses: {
          "200": {
            description: "Item details",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: { id: { type: "string" } },
                      required: ["id"],
                    },
                  },
                  required: ["ok", "data"],
                },
              },
            },
          },
          "400": errorResponseRef,
          "404": errorResponseRef,
        },
      },
    },
  };

  // Sort paths alphabetically for deterministic output
  const sortedPaths = Object.fromEntries(
    Object.entries(paths).sort(([a], [b]) => a.localeCompare(b)),
  );

  return {
    openapi: "3.1.0",
    info: {
      title: "Hono API Template",
      version: "1.0.0",
      description:
        "Hono + Cloudflare Workers + Drizzle D1 + JWT Authentication API",
    },
    tags: [
      { name: "Auth", description: "Authentication & token endpoints" },
      { name: "Health", description: "Service health & status endpoints" },
      { name: "Items", description: "Starter resource endpoints" },
    ],
    paths: sortedPaths,
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      schemas: {
        AuthInput: zodToOpenApiSchema(authSchema),
        RefreshInput: zodToOpenApiSchema(refreshSchema),
        CreateItemInput: zodToOpenApiSchema(createItemSchema),
        PublicUser: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            userName: { type: "string" },
            role: { type: "string", enum: ["super_admin", "admin", "user"] },
            createdAt: { type: "string" },
            updatedAt: { type: "string" },
          },
          required: ["id", "userName", "role", "createdAt", "updatedAt"],
        },
        AuthSuccessResponse: {
          type: "object",
          properties: {
            ok: { type: "boolean", example: true },
            data: {
              type: "object",
              properties: {
                user: { $ref: "#/components/schemas/PublicUser" },
                accessToken: { type: "string" },
                refreshToken: { type: "string" },
              },
              required: ["user", "accessToken", "refreshToken"],
            },
          },
          required: ["ok", "data"],
        },
        ErrorResponse: {
          type: "object",
          properties: {
            ok: { type: "boolean", example: false },
            error: {
              type: "object",
              properties: {
                code: { type: "string" },
                message: { type: "string" },
                details: {},
              },
              required: ["code", "message"],
            },
          },
          required: ["ok", "error"],
        },
      },
    },
  };
}
