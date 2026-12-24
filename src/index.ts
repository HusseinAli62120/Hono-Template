import { Hono } from "hono";
import type { AppEnv } from "./types/app.ts";
import { errorHandler, notFoundHandler } from "./errors/error-handler.ts";
import healthRoutes from "./routes/health.routes.ts";
import itemsRoutes from "./routes/items.routes.ts";
import authRoutes from "./routes/auth.routes.ts";

const app = new Hono<AppEnv>();

app.onError(errorHandler);
app.notFound(notFoundHandler);

app.get("/", (c) => {
  return c.json({
    ok: true,
    message: "Hono API Template",
    env: c.env.APP_ENV,
  });
});

app.route("/health", healthRoutes);
app.route("/items", itemsRoutes);
app.route("/auth", authRoutes);

export default app;
