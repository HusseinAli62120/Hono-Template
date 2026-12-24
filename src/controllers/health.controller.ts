import { factory } from "../lib/factory.ts";

export const getHealth = factory.defineHandler((c) => {
  return c.json({
    ok: true,
    status: "healthy",
    env: c.env.APP_ENV,
    timestamp: new Date().toISOString(),
  });
});
