import { getMpBackendBaseUrl } from "@/config-lib/mp-backend-base";
import { getMpUserId } from "@/utils/mp-session";

type MpMethod = "GET" | "POST" | "PUT" | "DELETE";

export type ShopMpRequestOptions = {
  method?: MpMethod;
  body?: unknown;
  query?: Record<string, string | number | undefined | null>;
};

/** 微信小程序部分基础库无 URLSearchParams，手写 query 拼接 */
function buildQueryString(query: Record<string, string | number | undefined | null>): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(query)) {
    if (v == null || v === "") continue;
    parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  }
  return parts.join("&");
}

/**
 * 调用 Next 后端 ` /api/mp/shop/* ` 等接口；自动带 `X-Mp-User-Id`（非登录态，仅与开发/后续会话对齐）。
 */
export async function shopMpRequestJson<T>(path: string, options: ShopMpRequestOptions = {}): Promise<T> {
  const base = getMpBackendBaseUrl();
  if (!base) {
    throw new Error("未配置后端地址（goc.config mpBackendApiBase / VITE_MP_BACKEND_API_BASE）");
  }
  let url = `${base}${path.startsWith("/") ? path : `/${path}`}`;
  const q = options.query;
  if (q) {
    const s = buildQueryString(q);
    if (s) url += `${url.includes("?") ? "&" : "?"}${s}`;
  }

  const method = options.method ?? "GET";
  const header: Record<string, string> = {
    "X-Mp-User-Id": getMpUserId(),
  };
  const body = options.body;
  if (body != null && method !== "GET" && method !== "DELETE") {
    header["Content-Type"] = "application/json";
  }

  const requestData =
    body != null && method !== "GET" && method !== "DELETE"
      ? typeof body === "string"
        ? body
        : JSON.stringify(body)
      : undefined;

  const res = await new Promise<UniApp.RequestSuccessCallbackResult>((resolve, reject) => {
    uni.request({
      url,
      method,
      header,
      data: requestData,
      success: resolve,
      fail: reject,
    });
  });

  const status = res.statusCode ?? 0;
  const data = res.data as T & { error?: string };
  if (status < 200 || status >= 300) {
    const msg =
      data && typeof data === "object" && "error" in data && typeof data.error === "string"
        ? data.error
        : `HTTP ${status}`;
    throw new Error(msg);
  }
  return data as T;
}
