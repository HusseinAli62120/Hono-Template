import type { ErrorHandler, NotFoundHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { AppEnv } from "../types/app.ts";
import { AppError, type ErrorCode } from "./app-error.ts";

interface StandardSchemaIssue {
  message: string;
  path?: ReadonlyArray<PropertyKey | { key: PropertyKey }> | string;
}

interface SlotValidationFailure {
  slot: string;
  issues: ReadonlyArray<StandardSchemaIssue>;
}

function hasValidationIssues(cause: unknown): cause is {
  issues: ReadonlyArray<StandardSchemaIssue | SlotValidationFailure>;
} {
  return (
    typeof cause === "object" &&
    cause !== null &&
    "issues" in cause &&
    Array.isArray((cause as { issues?: unknown }).issues)
  );
}

function isSlotFailure(
  item: StandardSchemaIssue | SlotValidationFailure,
): item is SlotValidationFailure {
  return (
    typeof item === "object" &&
    item !== null &&
    "issues" in item &&
    Array.isArray(item.issues)
  );
}

function formatIssuePath(
  path?: ReadonlyArray<PropertyKey | { key: PropertyKey }> | string,
): string | undefined {
  if (!path) return undefined;
  if (typeof path === "string") return path || undefined;
  if (path.length === 0) return undefined;
  return path
    .map((segment) =>
      typeof segment === "object" && segment !== null && "key" in segment
        ? String(segment.key)
        : String(segment),
    )
    .join(".");
}

function statusToErrorCode(status: number): ErrorCode {
  switch (status) {
    case 400:
      return "BAD_REQUEST";
    case 401:
      return "UNAUTHORIZED";
    case 403:
      return "FORBIDDEN";
    case 404:
      return "NOT_FOUND";
    case 409:
      return "CONFLICT";
    default:
      return "INTERNAL_SERVER_ERROR";
  }
}

export const errorHandler: ErrorHandler<AppEnv> = (err, c) => {
  // Handle AppError
  if (err instanceof AppError) {
    return c.json(
      {
        ok: false,
        error: {
          code: err.code,
          message: err.message,
          ...(err.details !== undefined ? { details: err.details } : {}),
        },
      },
      err.status,
    );
  }

  // Handle HTTPException (includes validation errors from middleware)
  if (err instanceof HTTPException) {
    const status = err.status as ContentfulStatusCode;

    if (hasValidationIssues(err.cause)) {
      const flatIssues = err.cause.issues.flatMap((entry) =>
        isSlotFailure(entry) ? entry.issues : [entry],
      );
      const issues = flatIssues.map((issue) => ({
        path: formatIssuePath(issue.path),
        message: issue.message,
      }));

      return c.json(
        {
          ok: false,
          error: {
            code: status === 400 ? "VALIDATION_ERROR" : "INTERNAL_SERVER_ERROR",
            message:
              status === 400
                ? "Validation failed"
                : "Response validation failed",
            details: issues,
          },
        },
        status,
      );
    }

    return c.json(
      {
        ok: false,
        error: {
          code: statusToErrorCode(status),
          message: err.message || "Request failed",
        },
      },
      status,
    );
  }

  console.error("[UnhandledError]", err);

  const isDev = c.env.APP_ENV === "development";
  const devDetails =
    isDev && err instanceof Error
      ? err.cause instanceof Error
        ? `${err.message} | Cause: ${err.cause.message}`
        : err.message
      : undefined;

  return c.json(
    {
      ok: false,
      error: {
        code: "INTERNAL_SERVER_ERROR" as ErrorCode,
        message: "An unexpected error occurred",
        ...(devDetails ? { details: devDetails } : {}),
      },
    },
    500,
  );
};

export const notFoundHandler: NotFoundHandler<AppEnv> = (c) => {
  return c.json(
    {
      ok: false,
      error: {
        code: "NOT_FOUND" as ErrorCode,
        message: `Route ${c.req.method} ${c.req.path} not found`,
      },
    },
    404,
  );
};
