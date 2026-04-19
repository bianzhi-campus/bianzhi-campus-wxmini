import type { GraphQLResponseBody } from "./types";

/**
 * 使用 uni.request 发请求，供微信小程序等无 fetch 的环境使用。
 * 与 CustomFetchFn 签名一致，可直接传给 GraphQLClient 的 fetchFn。
 */
export function uniRequestFetch(
  url: string,
  init: RequestInit
): Promise<{ ok: boolean; status: number; json: () => Promise<GraphQLResponseBody> }> {
  const method = (init.method === "POST" || init.method === "GET" ? init.method : "GET") as
    | "POST"
    | "GET"
    | "OPTIONS"
    | "HEAD"
    | "PUT"
    | "DELETE"
    | "TRACE"
    | "CONNECT";
  const data = init.body != null ? (init.body as string) : undefined;

  return new Promise((resolve, reject) => {
    uni.request({
      url,
      method,
      header: (init.headers as Record<string, string>) ?? {},
      data,
      success: (res) => {
        const status = res.statusCode ?? 0;
        const ok = status >= 200 && status < 300;
        resolve({
          ok,
          status,
          json: () => Promise.resolve((res.data ?? {}) as GraphQLResponseBody),
        });
      },
      fail: (err) => reject(err instanceof Error ? err : new Error(String(err))),
    });
  });
}
