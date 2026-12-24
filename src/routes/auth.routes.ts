import { Hono } from "hono";
import type { AppEnv } from "../types/app.ts";
import { login, signup } from "../controllers/auth.controller.ts";

const authRoutes = new Hono<AppEnv>();

authRoutes.post("/signup", signup);
authRoutes.post("/login", login);

export default authRoutes;
