# @league/client-vue

Vue 3 client for League, the Vue counterpart of `@league/client-react`
(`apps/client/react/`). Same pages and styling; built with Vue Router and
Pinia.

## Commands

```sh
pnpm dev           # dev server on http://localhost:5174 (proxies /api to :8000)
pnpm build         # type-check and build for production
pnpm preview       # preview the production build on http://localhost:4174
pnpm typecheck     # vue-tsc --build
pnpm lint          # eslint . --fix --cache
pnpm format        # prettier --write .
pnpm format:check  # prettier --check .
```

From the repo root, `pnpm dev` runs the server and both clients in parallel;
the React client keeps port 5173.

## Layout

```
src/
├─ router/index.ts   # routes: / → /login, /signup, /login, /dashboard, /saves, /saves/new, /saves/:saveId
├─ pages/            # LoginPage.vue, SignUpPage.vue, DashboardPage.vue, CreateSavePage.vue, SavesPage.vue, SavesDetailPage.vue
├─ lib/api.ts        # typed fetch wrapper + API helpers
├─ components/       # shared components
├─ composables/      # shared reactive logic
└─ styles/index.css  # Tailwind v4 entry
```

`@league/shared` is aliased to its TypeScript source in both
`vite.config.ts` and `tsconfig.app.json`, so shared edits hot-reload
without a build step.
