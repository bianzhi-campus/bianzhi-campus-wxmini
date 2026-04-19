import gocConfig from "../goc.config";

/** GraphQL 默认客户端实例的配置（endpoint、headers） */
export const graphqlClientInstanceConfig = {
  endpoint: gocConfig.endpoint,
  headers: gocConfig.headers,
};