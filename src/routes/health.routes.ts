import { Hono } from "hono";
import type { AppEnv } from "../types/app.ts";
import { getHealth } from "../controllers/health.controller.ts";

const healthRoutes = new Hono<AppEnv>();

healthRoutes.get("/", getHealth);

export default healthRoutes;
