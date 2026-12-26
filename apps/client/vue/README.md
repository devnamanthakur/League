# @league/client-vue

Vue 3 client for League, the idiomatic Vue counterpart of `@league/client-react`
(`apps/client/react/`). Same pages, API calls, styling and flows, built with
`<script setup lang="ts">`, Vue Router and Pinia. Uses the Vue counterparts of
the React client's tooling: `vue-router` for `react-router`, `pinia` for
`zustand`, and `shadcn-vue`'s Tailwind CSS for `shadcn`.

## Commands

```sh
pnpm dev           # dev server on http://localhost:5174 (proxies /api to :8000)
pnpm build         # type-check and build for production
pnpm start         # run the production build (delegates to `build`)
pnpm preview       # preview the production build on http://localhost:4174
pnpm typecheck     # vue-tsc --build
pnpm lint          # type-aware ESLint check
pnpm lint:fix      # apply safe ESLint fixes
pnpm clean         # remove dist/, coverage/, and local build caches
```

From the repo root, `pnpm dev` runs the server and both clients in parallel;
the React client keeps port 5173 and the Vue client uses 5174. Root
`pnpm preview` serves both built clients, and `pnpm clean` cleans every
workspace.

## Layout

```
src/
├─ main.ts                   # app bootstrap (Pinia + router)
├─ App.vue                   # centered shell + initial "Checking your session…" state
├─ router/index.ts           # routes + auth/guest navigation guards, catch-all 404
├─ stores/session.ts         # Pinia session store (check session, log in/up/out, userId)
├─ composables/useAsyncData.ts # cancellable latest-wins request lifecycle
├─ lib/api.ts                # typed fetch wrapper (native fetch + AbortController) + API modules
├─ components/league-table/  # LeagueTable shell + FixturesTable / StandingsTable
├─ pages/
│  ├─ LoginPage.vue          # POST /api/auth/logIn
│  ├─ SignUpPage.vue         # POST /api/auth/signUp
│  ├─ DashboardPage.vue      # links + logout
│  ├─ CreateSavePage.vue     # GET /api/competitions, POST /api/saves
│  ├─ JoinSavePage.vue       # POST /api/saves/joinSave
│  ├─ SavesPage.vue          # GET /api/saves
│  ├─ SavesDetailPage.vue    # save detail, team pick, host start/force-sim
│  ├─ FixturesPage.vue       # GET fixtures + POST result entry + matchday filter
│  ├─ StandingsPage.vue      # GET standings
│  └─ NotFoundPage.vue       # catch-all route
└─ styles/index.css          # Tailwind v4 + shadcn-vue theme tokens + Geist font
```

`@league/shared` is aliased to its TypeScript source in both
`vite.config.ts` and `tsconfig.app.json`, so shared edits hot-reload
without a build step.
