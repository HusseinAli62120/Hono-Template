import { Hono } from "hono";
import type { AppEnv } from "../types/app.ts";
import { login, me, signup } from "../controllers/auth.controller.ts";

const authRoutes = new Hono<AppEnv>();

authRoutes.post("/signup", signup);
authRoutes.post("/login", login);
authRoutes.get("/me", me);

export default authRoutes;
