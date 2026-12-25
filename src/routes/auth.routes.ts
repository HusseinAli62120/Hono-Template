import { Hono } from "hono";
import type { AppEnv } from "../types/app.ts";
import { login, me, refresh, signup } from "../controllers/auth.controller.ts";

const authRoutes = new Hono<AppEnv>();

authRoutes.post("/signup", signup);
authRoutes.post("/login", login);
authRoutes.post("/refresh", refresh);
authRoutes.get("/me", me);

export default authRoutes;
