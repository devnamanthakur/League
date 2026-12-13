# Football League Simulator

```
League/
├─ package.json                       # root scripts (dev, test, migrate, db:up)
├─ pnpm-workspace.yaml                # apps/*, packages/*
├─ tsconfig.base.json                 # shared TS config
├─ docker-compose.yml                 # postgres:16 + adminer
├─ .gitignore
├─ README.md
│
├─ apps/
│  ├─ server/                         # @league/server
│  │  ├─ .env.example                  # copy to .env, fill DATABASE_URL + SESSION_SECRET
│  │  ├─ package.json
│  │  ├─ tsconfig.json
│  │  ├─ vitest.config.ts
│  │  ├─ db/
│  │  │  ├─ migrations/
│  │  │  │  ├─ 001_init.sql
│  │  │  │  ├─ 002_indexes.sql
│  │  │  │  └─ ...                    # numbered, run in order
│  │  │  ├─ seed.sql                  # PL / La Liga presets
│  │  │  └─ migrate.ts                # hand-rolled migration runner
│  │  └─ src/
│  │     ├─ index.ts                  # bootstrap (listen)
│  │     ├─ app.ts                    # express app + route mounting
│  │     ├─ config.ts                 # env parsing
│  │     ├─ types.ts                  # server-local types
│  │     ├─ db/
│  │     │  ├─ pool.ts                # pg Pool
│  │     │  └─ queries/               # parameterized SQL, one file per resource
│  │     │     ├─ users.ts
│  │     │     ├─ saves.ts
│  │     │     ├─ seasons.ts
│  │     │     ├─ competitions.ts
│  │     │     ├─ seasonCompetitions.ts
│  │     │     ├─ teams.ts
│  │     │     ├─ fixtures.ts
│  │     │     ├─ results.ts
│  │     │     ├─ standings.ts        # the aggregation SQL
│  │     │     └─ qualification.ts    # ROW_NUMBER() top-N
│  │     ├─ domain/                   # pure logic (no SQL/HTTP)
│  │     │  ├─ scheduleGenerator.ts   # circle method, double RR, bye
│  │     │  ├─ tiebreakers.ts
│  │     │  ├─ qualification.ts
│  │     │  ├─ seasonAdvance.ts
│  │     │  └─ validation.ts
│  │     ├─ routes/
│  │     │  ├─ auth.ts
│  │     │  ├─ saves.ts
│  │     │  ├─ competitions.ts
│  │     │  ├─ seasons.ts
│  │     │  ├─ seasonCompetitions.ts
│  │     │  └─ fixtures.ts
│  │     ├─ middleware/
│  │     │  ├─ auth.ts                # session → req.user
│  │     │  ├─ validate.ts            # zod
│  │     │  └─ errorHandler.ts
│  │     ├─ utils/
│  │     │  ├─ password.ts            # argon2
│  │     │  └─ session.ts             # signed httpOnly cookie
│  │     └─ tests/
│  │        ├─ scheduleGenerator.test.ts
│  │        ├─ tiebreakers.test.ts
│  │        └─ qualification.test.ts
│  │
│  └─ client/                         # @league/client
│     ├─ package.json
│     ├─ tsconfig.json
│     ├─ vite.config.ts               # alias @league/shared → source
│     ├─ tailwind.config.ts
│     ├─ postcss.config.js
│     ├─ index.html
│     └─ src/
│        ├─ main.tsx
│        ├─ App.tsx
│        ├─ router.tsx
│        ├─ api/                      # fetch wrapper + TanStack Query hooks
│        │  ├─ client.ts
│        │  ├─ auth.ts
│        │  ├─ saves.ts
│        │  ├─ competitions.ts
│        │  ├─ seasonCompetitions.ts
│        │  └─ fixtures.ts
│        ├─ pages/
│        │  ├─ LoginPage.tsx
│        │  ├─ RegisterPage.tsx
│        │  ├─ DashboardPage.tsx      # save cards (#1, #2, + New)
│        │  ├─ NewSavePage.tsx        # name, pick competitions, add teams
│        │  ├─ SavePage.tsx           # league face cards
│        │  ├─ FixturesPage.tsx       # schedule + score entry
│        │  └─ StandingsPage.tsx
│        ├─ components/
│        │  ├─ Layout.tsx
│        │  ├─ SaveCard.tsx
│        │  ├─ CompetitionCard.tsx    # logo + name
│        │  ├─ FixtureRow.tsx
│        │  ├─ ScoreInput.tsx
│        │  └─ StandingsTable.tsx
│        ├─ hooks/
│        │  └─ useAuth.ts
│        ├─ lib/
│        │  └─ format.ts
│        └─ styles/
│           └─ index.css
│
└─ packages/
   └─ shared/                         # @league/shared
      ├─ package.json
      ├─ tsconfig.json
      └─ src/
         ├─ index.ts                  # re-exports
         ├─ types.ts                  # Competition, StandingRow, Fixture, Save…
         ├─ schemas.ts                # zod (server validation + client forms)
         └─ constants.ts              # POINTS, tiebreaker orders
```
