import { getMpBackendBaseUrl } from "@/config-lib/mp-backend-base";
import { getMpUserId } from "@/utils/mp-session";

export type MpProfile = {
  id: string;
  nickname: string | null;
  mobile: string | null;
  avatar_url: string | null;
  role: string;
};

/** 已登录时拉取个人资料（走 Next API，不经过 Hasura 匿名读 users） */
export async function fetchMpProfile(): Promise<MpProfile | null> {
  const uid = getMpUserId().trim();
  if (!uid) return null;

  const base = getMpBackendBaseUrl().replace(/\/$/, "");
  if (!base) {
    throw new Error("未配置后端地址");
  }

  const res = await new Promise<UniApp.RequestSuccessCallbackResult>((resolve, reject) => {
    uni.request({
      url: `${base}/api/mp/profile`,
      method: "GET",
      header: { "X-Mp-User-Id": uid },
      success: resolve,
      fail: reject,
    });
  });

  const status = res.statusCode ?? 0;
  const data = res.data as MpProfile & { error?: string };

  if (status === 401) return null;
  if (status < 200 || status >= 300) {
    throw new Error(data?.error || `HTTP ${status}`);
  }
  if (data?.error) {
    throw new Error(data.error);
  }
  if (!data?.id) return null;

  return {
    id: String(data.id),
    nickname: data.nickname ?? null,
    mobile: data.mobile ?? null,
    avatar_url: data.avatar_url ?? null,
    role: String(data.role ?? "user"),
  };
}
