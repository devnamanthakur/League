# League Vue Client

The Vue client for League, part of the League pnpm monorepo as `@league/client-vue`.

It is a small todo app that covers the client bootstrap: routing, shared state, Tailwind styling, and a `components` / `composables` / `store` layout.

## What's included

- Vue 3 and TypeScript
- Vite 8 with the Vue plugin
- Tailwind CSS 4
- Vue Router 5 with file-based routing
- Pinia for todo state management
- ESLint with Vue support, and Prettier

## Getting started

Install dependencies from the repository root:

```sh
pnpm install
```

Run the app:

```sh
pnpm --filter @league/client-vue dev
```

Or from this directory:

```sh
pnpm dev
```

- Development: <http://localhost:5174>
- Production preview: <http://localhost:4174>

## Scripts

| Command           | Description                  |
| ----------------- | ---------------------------- |
| `pnpm dev`        | Start the development server |
| `pnpm build`      | Type-check and build         |
| `pnpm preview`    | Preview the production build |
| `pnpm lint`       | Run ESLint                   |
| `pnpm type-check` | Run `vue-tsc`                |
| `pnpm format`     | Format files with Prettier   |

## Project structure

```text
src/
├── App.vue        Layout and router outlet
├── assets/        Imported assets (images, fonts)
├── components/    Reusable UI (NavBar, TodoItem)
├── composables/   Store access wrapper
├── css/           Tailwind entry
├── main.ts        App entry
├── pages/         Route pages
├── routes/        Router setup (file-based)
└── store/         Pinia todo store
```

## Routing

Routing is file-based. The `VueRouter()` plugin in `vite.config.ts` scans `src/pages` and generates the route table from the file names, so there is no route array to maintain. `src/routes/index.ts` creates the router with `createWebHistory`, passes the generated `routes` from `vue-router/auto-routes`, and enables hot updates for route changes in dev. Pages load lazily, so each page ships as its own chunk.

`src/pages/index.vue` serves `/` and `src/pages/about.vue` serves `/about`. Page file names are lowercase route paths: only an all-lowercase `index.vue` serves `/`, while `Index.vue` would serve `/Index`, so do not use PascalCase page file names. Route names are the file paths: `/` and `/about`. The plugin also generates route types in `typed-router.d.ts` at the package root. Keep that file committed so `pnpm type-check` works on a clean checkout; when you add or rename a page, commit the regenerated file with the change.

`App.vue` renders pages through `<RouterView />`. The navbar is the `NavBar` component in `src/components/NavBar.vue`; `App.vue` renders it above `<RouterView />` as the global layout, so it persists across the Todos and About pages without remounting on navigation.

To add a page:

1. Create a `.vue` file in `src/pages`. The file name becomes the path: `src/pages/settings.vue` serves `/settings`, and `src/pages/users/index.vue` serves `/users`.
2. Add a link in `src/components/NavBar.vue` when needed:

```vue
<RouterLink to="/settings">Settings</RouterLink>
```

## Path alias

`#` aliases live in `package.json` under `imports`.

```ts
import { useTodos } from "#composables/useTodos.ts";
import { useTodoStore } from "#store/todoStore.ts";
```

Available aliases: `#components`, `#composables`, `#store`, `#hooks`, `#css`, `#routes`, and `#assets`.

## Documentation

- [Vue](https://vuejs.org/)
- [Vue Router](https://router.vuejs.org/)
- [Vite](https://vite.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [TypeScript](https://www.typescriptlang.org/)
