import gocConfig from "../../../goc.config";
import { getMpBackendBaseUrl } from "@/config-lib/mp-backend-base";
import { graphqlClientInstanceConfig } from "@/project-config";

let cached: { token: string; expMs: number } | null = null;

/** 约 55 分钟内复用，避免频繁打 /api/mp/hasura-read-token */
const CACHE_MS = 55 * 60 * 1000;

async function fetchReadToken(): Promise<string> {
  const base = getMpBackendBaseUrl();
  if (!base) {
    throw new Error("未配置 mpBackendApiBase（VITE_MP_BACKEND_API_BASE / goc.config）");
  }
  const url = `${base}/api/mp/hasura-read-token`;
  const res = await new Promise<UniApp.RequestSuccessCallbackResult>((resolve, reject) => {
    uni.request({
      url,
      method: "GET",
      success: resolve,
      fail: reject,
    });
  });
  if (res.statusCode !== 200) {
    throw new Error(`hasura-read-token: HTTP ${res.statusCode ?? 0}`);
  }
  const data = res.data as { token?: string; error?: string };
  if (data?.error) throw new Error(data.error);
  if (!data?.token) throw new Error("hasura-read-token: 无 token");
  return data.token;
}

/**
 * 合并静态只读头 +（可选）后端签发的只读 Hasura JWT（Bearer）。
 * 拉 token 失败时仅返回静态头，GraphQL 可能因无权限失败。
 */
export async function getHasuraReadAuthHeaders(): Promise<Record<string, string>> {
  const extra = graphqlClientInstanceConfig.headers ?? {};
  if (gocConfig.hasuraReadUseUnauthenticatedRole) {
    return { ...extra };
  }
  const now = Date.now();
  if (!cached || cached.expMs < now + 60_000) {
    try {
      const token = await fetchReadToken();
      cached = { token, expMs: now + CACHE_MS };
    } catch {
      /* 保留旧缓存或仅静态头 */
    }
  }
  if (cached?.token) {
    return { ...extra, Authorization: `Bearer ${cached.token}` };
  }
  return { ...extra };
}
