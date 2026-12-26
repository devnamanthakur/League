import { createRouter, createWebHistory } from "vue-router";
import CreateSavePage from "@/pages/CreateSavePage.vue";
import DashboardPage from "@/pages/DashboardPage.vue";
import LoginPage from "@/pages/LoginPage.vue";
import SavesDetailPage from "@/pages/SavesDetailPage.vue";
import SavesPage from "@/pages/SavesPage.vue";
import SignUpPage from "@/pages/SignUpPage.vue";

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: "/", redirect: "/login" },
    { path: "/signup", name: "signup", component: SignUpPage },
    { path: "/login", name: "login", component: LoginPage },
    { path: "/dashboard", name: "dashboard", component: DashboardPage },
    { path: "/saves", name: "saves", component: SavesPage },
    { path: "/saves/new", name: "create-save", component: CreateSavePage },
    {
      path: "/saves/:saveId",
      name: "save-detail",
      component: SavesDetailPage,
    },
  ],
});

export default router;
