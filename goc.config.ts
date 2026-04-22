/**
 * 本地 / 构建环境配置（上线前改域名即可）
 * - Hasura：小程序端仅用于「只读」查询，禁止配置 admin secret。
 * - 只读鉴权（二选一）：
 *   1) 默认：向 mpBackendApiBase 取短期 JWT（/api/mp/hasura-read-token），Hasura 须为该 JWT 角色配置 SELECT；
 *   2) hasuraReadUseUnauthenticatedRole=true：不带 JWT，使用 Hasura 的 HASURA_GRAPHQL_UNAUTHORIZED_ROLE（同样须配置 SELECT）。
 * - 增删改：一律走 mpBackendApiBase 下的 REST API。
 */
const config = {

  hasuraGraphqlEndpoint:
    import.meta.env.VITE_HASURA_GRAPHQL_URL ??
    "https://hasura-bianzhi-campus-1.weweknow.com/v1/graphql",

  mpBackendApiBase:
    import.meta.env.VITE_MP_BACKEND_API_BASE ?? "http://127.0.0.1:3000",

  /** 为 true 时不请求 / 不携带 Bearer，依赖 Hasura 未登录角色 */
  hasuraReadUseUnauthenticatedRole:
    import.meta.env.VITE_HASURA_UNAUTH_ROLE === "1" ||
    import.meta.env.VITE_HASURA_UNAUTH_ROLE === "true",

  /** 合并进 GraphQL 请求的静态头（一般留空；勿写 admin secret） */
  hasuraReadHeaders: {} as Record<string, string>,
};

export default config;
