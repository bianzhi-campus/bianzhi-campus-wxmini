const LAST_SHOP_KEY = "lastVisitedShopId";

/** 进入店铺页成功后写入，供「我的」订单、购物车路由兜底 */
export function setLastVisitedShopId(shopId: string): void {
  const id = String(shopId ?? "").trim();
  if (!id) return;
  try {
    uni.setStorageSync(LAST_SHOP_KEY, id);
  } catch {
    /* ignore */
  }
}

export function getLastVisitedShopId(): string | null {
  try {
    const s = String(uni.getStorageSync(LAST_SHOP_KEY) ?? "").trim();
    return s || null;
  } catch {
    return null;
  }
}
