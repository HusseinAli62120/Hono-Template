import { cors } from "hono/cors";
import { factory } from "../lib/factory.ts";

export const corsMiddleware = factory.defineMiddleware((c, next) => {
  const allowedOrigins = c.env.CORS_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  return cors({
    origin: (origin) => (allowedOrigins.includes(origin) ? origin : ""),
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    credentials: true,
  })(c, next);
});
