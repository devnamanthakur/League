import { createPinia } from "pinia";
import { createApp } from "vue";
import App from "@/App.vue";
import router from "@/router";
import "@/styles/index.css";

const rootElement = document.getElementById("app");
if (!rootElement) {
  throw new Error("Root element #app not found in index.html");
}

createApp(App).use(createPinia()).use(router).mount(rootElement);
