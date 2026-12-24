import { Hono } from "hono";
import type { AppEnv } from "./types/app.ts";
import healthRoutes from "./routes/health.routes.ts";
import itemsRoutes from "./routes/items.routes.ts";

const app = new Hono<AppEnv>();

app.get("/", (c) => {
  return c.json({
    ok: true,
    message: "Hono API Template",
    env: c.env.APP_ENV,
  });
});

app.route("/health", healthRoutes);
app.route("/items", itemsRoutes);

export default app;
