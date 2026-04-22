import { getStoredCampusId } from "@/utils/campus-context";

const USER_KEY = "mpUserId";
const TOKEN_KEY = "mpHasuraJwt";

/** 已登录则返回用户 ID；未登录返回空字符串（请勿再默认写死 1） */
export function getMpUserId(): string {
  try {
    const v = String(uni.getStorageSync(USER_KEY) ?? "").trim();
    return v;
  } catch {
    return "";
  }
}

export function setMpUserId(id: string): void {
  try {
    uni.setStorageSync(USER_KEY, String(id).trim());
  } catch {
    /* ignore */
  }
}

export function getMpSessionToken(): string {
  try {
    return String(uni.getStorageSync(TOKEN_KEY) ?? "").trim();
  } catch {
    return "";
  }
}

export function setMpSessionToken(token: string): void {
  try {
    uni.setStorageSync(TOKEN_KEY, String(token).trim());
  } catch {
    /* ignore */
  }
}

export function isMpLoggedIn(): boolean {
  return getMpUserId().length > 0;
}

/** 未登录时弹窗并跳转「我的」；已登录返回 true */
export function ensureMpLoggedIn(message = "请先登录后使用"): boolean {
  if (isMpLoggedIn()) return true;
  uni.showModal({
    title: "提示",
    content: message,
    confirmText: "去登录",
    cancelText: "取消",
    success: (res) => {
      if (res.confirm) {
        uni.switchTab({ url: "/pages/mine/index" });
      }
    },
  });
  return false;
}

export function clearMpSession(): void {
  try {
    uni.removeStorageSync(USER_KEY);
    uni.removeStorageSync(TOKEN_KEY);
  } catch {
    try {
      uni.setStorageSync(USER_KEY, "");
      uni.setStorageSync(TOKEN_KEY, "");
    } catch {
      /* ignore */
    }
  }
}

/** 当前选中校区（与 `activeCampusId` 一致，下单/展示共用） */
export function getCheckoutCampusId(): string | null {
  return getStoredCampusId();
}
