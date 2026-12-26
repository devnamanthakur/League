import { createRouter, createWebHistory } from "vue-router";
import CreateSavePage from "@/pages/CreateSavePage.vue";
import DashboardPage from "@/pages/DashboardPage.vue";
import FixturesPage from "@/pages/FixturesPage.vue";
import JoinSavePage from "@/pages/JoinSavePage.vue";
import LoginPage from "@/pages/LoginPage.vue";
import NotFoundPage from "@/pages/NotFoundPage.vue";
import SavesDetailPage from "@/pages/SavesDetailPage.vue";
import SavesPage from "@/pages/SavesPage.vue";
import SignUpPage from "@/pages/SignUpPage.vue";
import StandingsPage from "@/pages/StandingsPage.vue";
import { useSessionStore } from "@/stores/session";

declare module "vue-router" {
  interface RouteMeta {
    requiresAuth?: boolean;
    guestOnly?: boolean;
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: "/", redirect: { name: "login" } },
    {
      path: "/signup",
      name: "signup",
      component: SignUpPage,
      meta: { guestOnly: true },
    },
    {
      path: "/login",
      name: "login",
      component: LoginPage,
      meta: { guestOnly: true },
    },
    {
      path: "/dashboard",
      name: "dashboard",
      component: DashboardPage,
      meta: { requiresAuth: true },
    },
    {
      path: "/create-save",
      name: "create-save",
      component: CreateSavePage,
      meta: { requiresAuth: true },
    },
    {
      path: "/join-save",
      name: "join-save",
      component: JoinSavePage,
      meta: { requiresAuth: true },
    },
    {
      path: "/saves",
      name: "saves",
      component: SavesPage,
      meta: { requiresAuth: true },
    },
    {
      path: "/saves/:saveId",
      name: "save-detail",
      component: SavesDetailPage,
      meta: { requiresAuth: true },
    },
    {
      path: "/saves/:saveId/fixtures",
      name: "fixtures",
      component: FixturesPage,
      meta: { requiresAuth: true },
    },
    {
      path: "/saves/:saveId/standings",
      name: "standings",
      component: StandingsPage,
      meta: { requiresAuth: true },
    },
    {
      path: "/:pathMatch(.*)*",
      name: "not-found",
      component: NotFoundPage,
    },
  ],
});

router.beforeEach(async (to) => {
  const session = useSessionStore();
  await session.checkSession();

  if (to.meta.requiresAuth && !session.isAuthed) {
    return { name: "login", replace: true };
  }

  if (to.meta.guestOnly && session.isAuthed) {
    return { name: "dashboard", replace: true };
  }
});

export default router;
