import { createFactory } from "hono/factory";
import type { AppEnv } from "../types/app.ts";

// Used to create controllers
export const factory = createFactory<AppEnv>();
