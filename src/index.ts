import { Hono } from "hono";
import type { AppEnv } from "./types/app.ts";

const app = new Hono<AppEnv>();

app.get("/", (c) => {
  return c.json({
    ok: true,
    message: "Hello Hono!",
    env: c.env.APP_ENV,
  });
});

export default app;
