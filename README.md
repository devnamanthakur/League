# Football League Simulator

A hosted website for playing shared football leagues (career saves) with friends:
the games give exhibition matches, this app adds the tournament structure —
shared saves with invite codes, team picks, entered results, AI-simulated
fixtures, and one shared standings table per save.

## Architecture

The server is layered top-to-bottom; each layer only talks to the one below it:

```
routes/      HTTP only — req/res, cookies, status codes, JSON
   ↓
services/    use-cases — orchestration (auth today; results next)
   ↓
db/queries/  SQL only — parameterized raw SQL via pg, rows normalized to camelCase
   ↓
db/pool.ts   Postgres
```

- `domain/` — pure logic, no SQL/HTTP: schedule generation, tiebreakers,
  validation, save-advance frontier helpers, and the sim engine.
- `middleware/` — auth (`requireAuth`), zod body validation, error handler.
- `utils/` — password hashing (argon2), HMAC-signed httpOnly cookie sessions,
  `ApiError` / `ApiResponse`.
- `packages/shared` (`@league/shared`) — the contract shared by server and
  client: types, zod schemas, and constants (including the fitted
  `PRESET_TEAM` ratings).

## Project structure

```
League/
├─ package.json                       # metadata + root scripts (dev, build, start, preview, lint, test, ...)
├─ pnpm-workspace.yaml                # workspace layout, exact version pinning
├─ eslint.config.mjs                  # shared ESLint config (server, shared, React)
├─ scripts/clean.mjs                  # cross-platform clean helper
├─ tsconfig.base.json                 # shared TS config
├─ docker-compose.yml                 # postgres:16 + adminer
├─ .gitignore
├─ README.md
│
├─ apps/
│  ├─ server/                         # @league/server
│  │  ├─ package.json
│  │  ├─ tsconfig.json                # typecheck/dev config (shared source paths)
│  │  ├─ tsconfig.build.json          # tsc production build → dist/
│  │  ├─ vitest.config.ts
│  │  ├─ .env.example                 # DATABASE_URL, SESSION_SECRET, PORT
│  │  ├─ db/
│  │  │  ├─ migrations/
│  │  │  │  ├─ 001_init.sql
│  │  │  │  └─ 002_indexes.sql        # numbered, run in order
│  │  │  └─ ratings/                  # offline ratings-fitting pipeline (fit_ratings.py)
│  │  └─ src/
│  │     ├─ main.ts                   # bootstrap (listen)
│  │     ├─ app.ts                    # express app + route mounting
│  │     ├─ config.ts                 # env parsing (validates DATABASE_URL, SESSION_SECRET)
│  │     ├─ cli/
│  │     │  ├─ migrate.ts             # hand-rolled migration runner (built → dist/cli)
│  │     │  └─ seed.ts                # PRESET_TEAM + PRESET_COMPETITION (bulk insert)
│  │     ├─ db/
│  │     │  ├─ pool.ts                # pg Pool + query()
│  │     │  └─ queries/               # SQL only, one file per resource
│  │     │     └─ user.ts             # findUserByEmail, insertUser
│  │     ├─ services/                 # use-case orchestration over domain + queries
│  │     │  ├─ authService.ts         # signUp / signIn → { user, token }
│  │     │  └─ authService.test.ts
│  │     ├─ domain/                   # pure logic (no SQL/HTTP), tests colocated
│  │     │  ├─ schedularGenerator.ts  # circle method, double RR, bye
│  │     │  ├─ tiebreakers.ts
│  │     │  ├─ simEngine.ts           # xG model + Poisson + per-fixture seeded sim
│  │     │  ├─ saveAdvance.ts         # human/AI fixture frontier helpers
│  │     │  └─ validation.ts
│  │     ├─ routes/                   # HTTP only
│  │     │  └─ auth.routes.ts         # POST /auth/signUp, /auth/logIn, /auth/logOut · GET /auth/me
│  │     ├─ middleware/
│  │     │  ├─ auth.ts                # session cookie → req.user
│  │     │  ├─ validate.ts            # zod body validation
│  │     │  └─ errorhandler.ts        # ApiError → JSON
│  │     └─ utils/
│  │        ├─ password.ts            # argon2 hash/verify
│  │        ├─ session.ts             # signed httpOnly cookie (7d TTL)
│  │        ├─ ApiError.ts
│  │        └─ ApiResponse.ts
│  │
│  └─ client/
│     └─ react/                       # @league/client-react
│        ├─ package.json
│        ├─ tsconfig.json
│        ├─ vite.config.ts            # alias @league/shared → source, @ → src; /api proxy → :8000; dev :5173, preview :4173
│        ├─ index.html
│        └─ src/
│           ├─ main.tsx               # React root + TanStack Query provider
│           ├─ App.tsx
│           ├─ router.tsx             # /, /login, /signup, /dashboard, /saves/* (+ auth guards, catch-all)
│           ├─ lib/api.ts             # shared fetch helper + API modules (native fetch, no query cache)
│           ├─ pages/
│           │  ├─ LoginPage.tsx       # POST /api/auth/logIn
│           │  ├─ SignUpPage.tsx      # POST /api/auth/signUp
│           │  ├─ DashboardPage.tsx   # links + logout
│           │  ├─ CreateSavePage.tsx  # GET /api/competitions, POST /api/saves
│           │  ├─ JoinSavePage.tsx    # POST /api/saves/joinSave
│           │  ├─ SavesPage.tsx       # GET /api/saves
│           │  ├─ SavesDetail.tsx     # save detail, team pick, host start/force-sim
│           │  ├─ FixturesPage.tsx    # GET fixtures + POST result entry
│           │  └─ StandingsPage.tsx   # GET standings
│           ├─ components/            # shared UI components (.gitkeep)
│           ├─ hooks/                 # shared hooks (.gitkeep)
│           ├─ store/                 # zustand stores (.gitkeep)
│           └─ styles/
│              └─ index.css
│
└─ packages/
   └─ shared/                         # @league/shared
      ├─ package.json
      ├─ tsconfig.json
      └─ src/
         ├─ index.ts                  # re-exports
         ├─ types.ts                  # User, Save, SeasonTeam, Fixture, Result…
         ├─ schema.ts                 # zod inputs (signUp/logIn, …)
         └─ constants.ts              # points, limits, PRESET_COMPETITION, PRESET_TEAM (fitted ratings)
```

The Vue 3 rewrite of the client lives in `apps/client/vue/`
(`@league/client-vue`, dev server on :5174) — same pages and flows, built with
Vue Router and Pinia; see `apps/client/vue/README.md`.

## Implemented 

- **Auth API** — `POST /auth/signUp`, `POST /auth/logIn`, `POST /auth/logOut`,
  `GET /auth/me`, behind argon2 + HMAC cookie sessions; client login/signup
  pages call them via the Vite `/api` proxy.
- **Sim engine** (`domain/simEngine.ts`) — deterministic per-fixture results:
  FNV-1a seed hash → mulberry32 → log-linear xG from attack/defence/midfield
  ratings (frozen fitted constants) → Poisson sampling. Covered by
  `domain/simEngine.test.ts` (calibration bands verified).
- **Pure domain** — double round-robin schedule generator, tiebreaker
  ordering, save-advance frontier helpers, validation — all unit-tested.
- **DB** — numbered migrations, seed from `PRESET_TEAM` / `PRESET_COMPETITION`.

## Next slices

1. **Results layer** on the services pattern: `db/queries/results.ts` →
   `services/resultsService.ts` → `routes/results.routes.ts` (idempotent
   insert; ratings and `rngSeed` read live; goals-only storage).
2. **Save creation API** (save + seasonTeams + generated fixtures), then the
   remaining saves/seasons/standings endpoints and client screens. See
   `todo.md` for the full build order.

## Commands

```bash
pnpm install

# dev: tsx server :8000 + React client :5173 + Vue client :5174 (no build needed)
pnpm dev

# database (Postgres :5433, Adminer :8080)
# migrate/seed run compiled JS, so build shared + server first
pnpm db:up
pnpm build
pnpm migrate
pnpm --filter @league/server seed

# production builds / runs
pnpm build          # shared → server (tsc) + React/Vue (Vite), in dependency order
pnpm start          # compiled server + frontend builds (frontend start delegates to build)
pnpm preview        # serve React :4173 and Vue :4174 production builds

# checks
pnpm lint
pnpm lint:fix
pnpm typecheck
pnpm test
pnpm clean          # remove dist/, coverage/, and local build caches
```
