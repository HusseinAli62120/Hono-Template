import { Hono } from "hono";
import type { AppEnv } from "./types/app.ts";
import { errorHandler, notFoundHandler } from "./errors/error-handler.ts";
import { corsMiddleware } from "./middleware/cors.ts";
import healthRoutes from "./routes/health.routes.ts";
import itemsRoutes from "./routes/items.routes.ts";
import authRoutes from "./routes/auth.routes.ts";
import docsRoutes from "./routes/docs.routes.ts";

const app = new Hono<AppEnv>();

app.onError(errorHandler);
app.notFound(notFoundHandler);
app.use("*", corsMiddleware);

app.route("/health", healthRoutes);
app.route("/items", itemsRoutes);
app.route("/auth", authRoutes);
app.route("/docs", docsRoutes);

export default app;
