import { createSSRApp } from "vue";
import * as Pinia from 'pinia'
import '@/config-lib/graphql-client' // 初始化默认 Hasura 客户端
import App from "./App.vue";
export function createApp() {
  const app = createSSRApp(App);
  app.use(Pinia.createPinia())
  return {
    app,
    Pinia
  };
}
