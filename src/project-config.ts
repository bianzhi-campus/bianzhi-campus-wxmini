import gocConfig from "../goc.config";

/** GraphQL 默认实例：仅只读 Hasura + 非敏感头 */
export const graphqlClientInstanceConfig = {
  endpoint: gocConfig.hasuraGraphqlEndpoint,
  headers: gocConfig.hasuraReadHeaders ?? {},
};

export const mpBackendApiBase = gocConfig.mpBackendApiBase;
