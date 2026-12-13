import { createApp } from "vue";
import { createPinia } from "pinia";
import "#css/index.css";
import App from "./App.vue";
import router from "#routes/index.ts";

createApp(App).use(createPinia()).use(router).mount("#app");
