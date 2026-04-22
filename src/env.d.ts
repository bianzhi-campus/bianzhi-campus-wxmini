/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_HASURA_GRAPHQL_URL?: string;
  readonly VITE_MP_BACKEND_API_BASE?: string;
  /** 为 true/1 时不带 JWT，使用 Hasura HASURA_GRAPHQL_UNAUTHORIZED_ROLE */
  readonly VITE_HASURA_UNAUTH_ROLE?: string;
}

declare module '*.vue' {
  import { DefineComponent } from 'vue'
  // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/ban-types
  const component: DefineComponent<{}, {}, any>
  export default component
}
