import { jwt } from "hono/jwt";
import { factory } from "../lib/factory.ts";

export const authMiddleware = factory.defineMiddleware((c, next) => {
  return jwt({
    secret: c.env.ACCESS_TOKEN_SECRET,
    alg: "HS256",
  })(c, next);
});
