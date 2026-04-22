import { getMpBackendBaseUrl } from "@/config-lib/mp-backend-base";

export type WxPhoneLoginResult = {
  userId: string;
  token: string;
};

/**
 * 手机号快捷登录：`button` `open-type="getPhoneNumber"` 回调里的 `e.detail.code`
 */
export async function wxPhoneNumberLogin(phoneCode: string): Promise<WxPhoneLoginResult> {
  const base = getMpBackendBaseUrl().replace(/\/$/, "");
  if (!base) {
    throw new Error("未配置后端地址");
  }
  const url = `${base}/api/auth/wx-login`;
  const res = await new Promise<UniApp.RequestSuccessCallbackResult>((resolve, reject) => {
    uni.request({
      url,
      method: "POST",
      header: { "Content-Type": "application/json" },
      data: JSON.stringify({ code: phoneCode, codeSource: "phone" }),
      success: resolve,
      fail: reject,
    });
  });
  const status = res.statusCode ?? 0;
  const data = res.data as { userId?: string; token?: string; error?: string };
  if (status < 200 || status >= 300) {
    throw new Error(data?.error || `登录失败 HTTP ${status}`);
  }
  if (data?.error) {
    throw new Error(data.error);
  }
  const userId = data?.userId != null ? String(data.userId).trim() : "";
  const token = data?.token != null ? String(data.token).trim() : "";
  if (!userId || !token) {
    throw new Error("登录响应异常");
  }
  return { userId, token };
}
