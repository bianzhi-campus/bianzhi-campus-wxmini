import { graphqlClientInstanceConfig as config } from "@/project-config";
import { GraphQLClient } from "./graphql-client";
import { getHasuraReadAuthHeaders } from "./hasura-read-headers";
import { uniRequestFetch } from "./uni-fetch";
import type { RequestInterceptor, ResponseInterceptor } from "./types";

const endpoint = config.endpoint;
const headers = config.headers ?? {};

const requestInterceptor: RequestInterceptor = async (cfg) => ({
  ...cfg,
  headers: {
    ...cfg.headers,
    ...headers,
    ...(await getHasuraReadAuthHeaders()),
  },
});

const responseInterceptor: ResponseInterceptor = (response) => response;

/** 小程序等环境无 fetch，使用 uni.request */
const fetchFn = typeof uni !== "undefined" ? uniRequestFetch : undefined;

let clientInstance: GraphQLClient | null = null;

function getClientInstance(): GraphQLClient {
  if (clientInstance) return clientInstance;
  clientInstance = new GraphQLClient({
    endpoint,
    headers,
    requestInterceptor,
    responseInterceptor,
    fetchFn,
  });
  if (typeof window !== "undefined" && !(window as unknown as { graphqlClient: GraphQLClient }).graphqlClient) {
    (window as unknown as { graphqlClient: GraphQLClient }).graphqlClient = clientInstance;
  }
  if (typeof globalThis !== "undefined" && !(globalThis as unknown as { graphqlClient: GraphQLClient }).graphqlClient) {
    (globalThis as unknown as { graphqlClient: GraphQLClient }).graphqlClient = clientInstance;
  }
  return clientInstance;
}

export function getClient(): GraphQLClient {
  return getClientInstance();
}

export const GraphqlClientInstance = getClientInstance();
export default GraphqlClientInstance;
