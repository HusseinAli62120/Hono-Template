# Hono Cloudflare Workers Template

A production-ready backend template built with **Hono v5** on **Cloudflare Workers**, featuring modular routes/controllers, Zod validation, centralized error handling, **Drizzle ORM** with **Cloudflare D1**, **JWT authentication**, **Swagger UI / OpenAPI 3.1 docs**, **Vitest** unit tests, **Prettier**, and **GitHub Actions CI**.

## 🚀 Tech Stack

- **Framework:** [Hono v5](https://hono.dev)
- **Runtime & Deploy:** Cloudflare Workers (`cf` CLI + `@cloudflare/vite-plugin`)
- **Database & ORM:** Cloudflare D1 (SQLite) + [Drizzle ORM](https://orm.drizzle.team) & Drizzle Kit
- **Validation:** [Zod v4](https://zod.dev) (native Standard Schema support in Hono v5)
- **Auth:** Hono built-in `hono/jwt` (separate access & refresh secrets) + Web Crypto PBKDF2 password hashing
- **API Docs:** OpenAPI 3.1 + Swagger UI (`@hono/swagger-ui`)
- **Testing:** [Vitest](https://vitest.dev) with in-memory `node:sqlite` D1 shim
- **Formatting & CI:** Prettier + GitHub Actions

## ⌨️ Project Structure

```text
├── .github/workflows/ci.yml   # CI: format, typecheck, OpenAPI check, test, build
├── migrations/                # Drizzle-generated SQL migrations for D1
├── scripts/
│   └── openapi.ts             # Generates & verifies openapi.json against app routes
├── src/
│   ├── index.ts               # App entrypoint, global middleware, error handlers, routes
│   ├── controllers/           # Route handlers using factory.defineHandler()
│   ├── db/                    # Drizzle schema (schema.ts) and D1 client factory (index.ts)
│   ├── docs/                  # OpenAPI 3.1 spec builder (openapi.ts)
│   ├── errors/                # AppError classes and global onError / notFound handlers
│   ├── lib/                   # Shared Hono factory and Web Crypto password helper
│   ├── middleware/            # JWT auth and per-environment CORS middleware
│   ├── routes/                # Modular Hono sub-routers
│   ├── schemas/               # Zod request validation schemas
│   ├── types/                 # Shared AppEnv & JwtPayload types
│   └── utils/                 # Token creation helpers
├── tests/                     # Vitest unit/integration tests + in-memory D1 helper
├── cloudflare.config.ts       # Mode-aware Cloudflare bindings & environments
├── drizzle.config.ts          # Drizzle Kit & local D1 Studio config
├── openapi.json               # Generated OpenAPI spec snapshot
└── vitest.config.ts           # Vitest configuration
```

## 💻 Getting Started

### Prerequisites

- **Node.js 24+** (uses built-in `node:sqlite` for tests and native TypeScript execution for scripts)
- **Windows:** If not already installed, you may need the Microsoft Visual C++ Redistributable (x64) for `workerd`:
  ```powershell
  winget install Microsoft.VCRedist.2015+.x64
  ```

### 1. Install dependencies

```bash
npm install
```

### 2. Configure local secrets

Copy `.dev.vars.example` to `.dev.vars` and fill in your local secrets:

```bash
cp .dev.vars.example .dev.vars
```

`.dev.vars` is gitignored and used automatically during local development.

### 3. Generate types & start the dev server

```bash
npm run typecheck
npm run dev
```

### 4. Local D1 database & Drizzle Studio

1. Generate SQL migrations after editing `src/db/schema.ts`:
   ```bash
   npm run db:generate
   ```
2. With `npm run dev` running, hit any endpoint that queries `c.env.DB` (e.g., `GET /items` or `POST /auth/signup`) once so Miniflare initializes the local `.sqlite` file under `.cloudflare/state/v3/d1/`.
3. Apply migrations to the local database:
   ```bash
   npm run db:migrate:local
   ```
4. Launch **Drizzle Studio** to browse and edit local tables visually:
   ```bash
   npm run db:studio
   ```

## 💾 Scripts

### Development, Build & Deploy

| Script                   | Description                                 |
| ------------------------ | ------------------------------------------- |
| `npm run dev`            | Start local dev server (`development` mode) |
| `npm run dev:staging`    | Start local dev server (`staging` mode)     |
| `npm run dev:prod`       | Start local dev server (`production` mode)  |
| `npm run build`          | Build production Worker bundle              |
| `npm run build:dev`      | Build Worker bundle in `development` mode   |
| `npm run build:staging`  | Build Worker bundle in `staging` mode       |
| `npm run deploy:staging` | Deploy Worker to `staging`                  |
| `npm run deploy:prod`    | Deploy Worker to `production`               |

### Database (Drizzle + D1)

| Script                                 | Description                                         |
| -------------------------------------- | --------------------------------------------------- |
| `npm run db:generate`                  | Generate SQL migration from `src/db/schema.ts`      |
| `npm run db:migrate:local`             | Apply migrations to the local D1 SQLite file        |
| `npm run db:migrate:remote -- <db-id>` | Apply migrations to a remote Cloudflare D1 database |
| `npm run db:studio`                    | Open Drizzle Studio against the local D1 database   |

### API Docs (OpenAPI & Swagger UI)

| Script                     | Description                                                 |
| -------------------------- | ----------------------------------------------------------- |
| `npm run openapi:generate` | Sync `openapi.json` with registered routes & Zod schemas    |
| `npm run openapi:check`    | Verify `openapi.json` is up to date (exits non-zero if not) |

While running locally, open:

- **Swagger UI:** `/docs` (dark mode by default, search bar, alphabetically sorted, collapsed by default)
- **OpenAPI JSON:** `/docs/openapi.json`

### Testing, Formatting & Typecheck

| Script                 | Description                                                |
| ---------------------- | ---------------------------------------------------------- |
| `npm test`             | Run the Vitest suite once                                  |
| `npm run test:watch`   | Run Vitest in watch mode                                   |
| `npm run format`       | Format codebase with Prettier                              |
| `npm run format:check` | Check formatting without modifying files                   |
| `npm run typecheck`    | Regenerate `.cloudflare/types` and run TypeScript checking |

## Environments & Bindings

Environments (`development`, `staging`, `production`) are configured in `cloudflare.config.ts` via `defineConfig(({ mode }) => ...)` and selected with `--mode`:

- **Bindings:** `APP_ENV`, `CORS_ORIGIN`, `DB` (D1), `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`.
- After adding or modifying bindings in `cloudflare.config.ts`, run `npm run typecheck` to regenerate `.cloudflare/types/index.d.ts`.
- Before deploying remotely, add your real Cloudflare D1 database `id`s and frontend `corsOrigin` URLs in `cloudflare.config.ts` and upload your secrets to Cloudflare.

## Built-in Routes

### Auth (`/auth`) — Ready to Use

Fully implemented authentication flow backed by Drizzle + D1, Web Crypto PBKDF2 password hashing, and Hono's `hono/jwt` with separate `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET` bindings:

- `POST /auth/signup` — Register a new user and return `{ user, accessToken, refreshToken }`.
- `POST /auth/login` — Authenticate credentials and return `{ user, accessToken, refreshToken }`.
- `POST /auth/refresh` — Verify a refresh token and issue a fresh `{ accessToken, refreshToken }` pair.
- `GET /auth/me` — Protected by `authMiddleware`; returns the decoded JWT payload (`sub`, `iat`, `exp`).

### Health (`/health`)

- `GET /health` — Returns service health status, active `APP_ENV`, and an ISO timestamp.

### Items (`/items`) — Starter Example

`src/routes/items.routes.ts`, `src/controllers/items.controller.ts`, and `src/schemas/items.schema.ts` are included as a reference example to illustrate how routes, `factory.defineHandler()` controllers, and Zod schemas are structured.

- **Local DB bootstrap:** On a fresh local setup, hitting `GET /items` while `npm run dev` is running triggers Miniflare to create the local D1 `.sqlite` file so you can immediately run `npm run db:migrate:local`.
- **Cleanup:** Remove the `items` route, controller, schema, and its mount in `src/index.ts` (and entries in `src/docs/openapi.ts`) if you don't need them, then run `npm run openapi:generate` to sync `openapi.json`.

## 🚦 CI

GitHub Actions (`.github/workflows/ci.yml`) runs on pushes and pull requests to `main`:

1. `npm run format:check`
2. `npm run typecheck`
3. `npm run openapi:check`
4. `npm test`
5. `npm run build`

## 📃 References

- [Hono Documentation](https://hono.dev/docs/)
- [Cloudflare Workers & D1 Documentation](https://developers.cloudflare.com/workers/)
- [Drizzle ORM (D1 Guide)](https://orm.drizzle.team/docs/connect-cloudflare-d1)
- [Zod Documentation](https://zod.dev/)
- [Vitest Documentation](https://vitest.dev/)
- [OpenAPI 3.1 Specification](https://spec.openapis.org/oas/v3.1.0)
- [Prettier Documentation](https://prettier.io/docs/)
