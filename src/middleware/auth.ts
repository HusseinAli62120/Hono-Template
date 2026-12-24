import { jwt } from "hono/jwt";
import { factory } from "../lib/factory.ts";

export const authMiddleware = factory.defineMiddleware((c, next) => {
  return jwt({
    secret: c.env.JWT_SECRET,
    alg: "HS256",
  })(c, next);
});
