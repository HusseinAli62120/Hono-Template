import { createFactory } from "hono/factory";
import type { AppEnv } from "../types/app.ts";

export const factory = createFactory<AppEnv>();
