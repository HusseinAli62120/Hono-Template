import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

const ENVIRONMENTS = {
  development: {
    workerName: "hono-template-dev",
    appEnv: "development",
    corsOrigin: "http://localhost:5173,http://localhost:3000",
  },
  staging: {
    workerName: "hono-template-staging",
    appEnv: "staging",
    corsOrigin: "https://staging.example.com",
  },
  production: {
    workerName: "hono-template",
    appEnv: "production",
    corsOrigin: "https://example.com",
  },
} as const;

// Get the three envrioment from the above object
type EnvironmentName = keyof typeof ENVIRONMENTS;

export default defineConfig(({ mode }) => {
  // Check if the environment set is valid, and get it
  const envName: EnvironmentName =
    mode && mode in ENVIRONMENTS ? (mode as EnvironmentName) : "development";
  const current = ENVIRONMENTS[envName];

  return {
    worker: {
      name: current.workerName,
      compatibilityDate: "2026-12-17",
      entrypoint,
      env: {
        APP_ENV: bindings.text(current.appEnv),
        CORS_ORIGIN: bindings.text(current.corsOrigin),
        DB: bindings.d1(),
        ACCESS_TOKEN_SECRET: bindings.secret(),
        REFRESH_TOKEN_SECRET: bindings.secret(),
      },
    },
  };
});
