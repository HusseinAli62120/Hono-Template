import type { JwtVariables } from "hono/jwt";

export interface JwtPayload {
  sub: string;
  iat: number;
  exp: number;
}

export interface AppEnv {
  Bindings: Env;
  Variables: JwtVariables<JwtPayload>;
}
