# League React Client

The React client for League, part of the League pnpm monorepo as `@league/client-react`.

It is a small todo app that covers the client bootstrap: routing, shared state, Tailwind styling, and a `components` / `hooks` / `store` layout.

## What's included

- React 19 and TypeScript
- Vite 8 with the React plugin
- Tailwind CSS 4
- React Router 8
- Zustand for todo state management
- ESLint and Prettier

## Getting started

Install dependencies from the repository root:

```sh
pnpm install
```

Run the app:

```sh
pnpm --filter @league/client-react dev
```

Or from this directory:

```sh
pnpm dev
```

- Development: <http://localhost:5173>
- Production preview: <http://localhost:4173>

## Scripts

| Command           | Description                  |
| ----------------- | ---------------------------- |
| `pnpm dev`        | Start the development server |
| `pnpm build`      | Type-check and build         |
| `pnpm preview`    | Preview the production build |
| `pnpm lint`       | Run ESLint                   |
| `pnpm type-check` | Run the TypeScript checker   |
| `pnpm format`     | Format files with Prettier   |

## Project structure

```text
src/
├── assets/       Imported assets (images, fonts)
├── components/   Reusable UI (NavBar, TodoItem)
├── css/          Tailwind entry
├── hooks/        React hooks
├── main.tsx      App entry
├── pages/        Route pages
├── routes/       Route definitions
└── store/        Zustand todo store
```

## Routing

Routes live in `src/routes/AppRouter.tsx`. The app uses a layout route with `<Outlet />`, so every page renders inside the shared page shell. The navbar is the `NavBar` component in `src/components/NavBar.tsx`; the layout renders it above `<Outlet />`, so it persists across the Todos and About pages without remounting on navigation.

To add a page:

1. Create `src/pages/SettingsPage.tsx`.
2. Import it in `src/routes/AppRouter.tsx`.
3. Add a child route.

```tsx
import SettingsPage from "@/pages/SettingsPage.tsx";

<Route path="/settings" element={<SettingsPage />} />;
```

Add a nav link in `src/components/NavBar.tsx` when needed:

```tsx
<NavLink to="/settings" className={navClass}>
  Settings
</NavLink>
```

## Path alias

`#` aliases live in `package.json` under `imports`.

```tsx
import { TodoItem } from "#components/TodoItem.tsx";
import { useTodoStore } from "#store/todo-store.ts";
```

Available aliases: `#components`, `#composables`, `#store`, `#hooks`, `#css`, `#routes`, and `#assets`.

## Documentation

- [React](https://react.dev/)
- [React Router](https://reactrouter.com/)
- [Vite](https://vite.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [TypeScript](https://www.typescriptlang.org/)
