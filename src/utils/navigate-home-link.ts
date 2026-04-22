import type { HomeLinkConfig } from "./home-page-config";

function linkType(link: HomeLinkConfig | undefined): string {
  return String(link?.type ?? "none").trim() || "none";
}

/** 与 pages.json 中 tabBar.list 的 pagePath 对应（须用 switchTab） */
const TAB_PAGE_PATHS = new Set(["/pages/index/index", "/pages/mine/index"]);

function normalizeMiniPath(path: string): string {
  const p = path.trim();
  return p.startsWith("/") ? p : `/${p}`;
}

function isTabBarPage(pathWithQuery: string): boolean {
  const pathOnly = normalizeMiniPath(pathWithQuery.split("?")[0] || "");
  return TAB_PAGE_PATHS.has(pathOnly);
}

function buildQueryString(query: Record<string, unknown> | undefined): string {
  if (!query || typeof query !== "object") return "";
  const parts: string[] = [];
  for (const [k, v] of Object.entries(query)) {
    if (v == null) continue;
    parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  }
  return parts.length ? `?${parts.join("&")}` : "";
}

/**
 * 处理首页轮播 / 金刚区配置的点击跳转
 */
export function navigateFromHomeLink(link: HomeLinkConfig | undefined): void {
  const t = linkType(link);
  if (t === "none") return;

  if (t === "shop") {
    const shopId = String(link?.shop_id ?? "").trim();
    if (!shopId) {
      uni.showToast({ title: "店铺信息不完整", icon: "none" });
      return;
    }
    uni.navigateTo({
      url: `/subPackages/shop/index?shopId=${encodeURIComponent(shopId)}`,
      fail: () => {
        uni.showToast({ title: "无法打开店铺页", icon: "none" });
      },
    });
    return;
  }

  if (t === "mini_page") {
    let path = String(link?.path ?? "").trim();
    if (!path) {
      uni.showToast({ title: "页面路径为空", icon: "none" });
      return;
    }
    const full = normalizeMiniPath(path);
    const qs = buildQueryString(link?.query as Record<string, unknown> | undefined);
    const urlWithQs = `${full}${qs}`;
    if (isTabBarPage(urlWithQs)) {
      if (qs) {
        uni.showToast({ title: "Tab 页不支持带参数跳转", icon: "none" });
      }
      uni.switchTab({
        url: full,
        fail: () => {
          uni.showToast({ title: "无法打开页面", icon: "none" });
        },
      });
      return;
    }
    uni.navigateTo({
      url: urlWithQs,
      fail: () => {
        uni.showToast({ title: "页面未注册或无法打开", icon: "none" });
      },
    });
    return;
  }

  if (t === "h5") {
    const url = String(link?.url ?? "").trim();
    if (!url) {
      uni.showToast({ title: "链接为空", icon: "none" });
      return;
    }
    uni.navigateTo({
      url: `/pages/webview/index?url=${encodeURIComponent(url)}`,
      fail: () => {
        uni.showToast({ title: "无法打开网页", icon: "none" });
      },
    });
    return;
  }

  uni.showToast({ title: "暂不支持的跳转类型", icon: "none" });
}
