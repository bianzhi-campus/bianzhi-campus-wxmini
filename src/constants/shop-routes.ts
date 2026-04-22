/** 店铺分包路径前缀（与 pages.json subPackages/shop 一致） */
export const SHOP_PKG = "/subPackages/shop";

export function shopIndexUrl(shopId: string): string {
  return `${SHOP_PKG}/index?shopId=${encodeURIComponent(shopId)}`;
}

export function shopGoodsUrl(shopId: string): string {
  return `${SHOP_PKG}/goods?shopId=${encodeURIComponent(shopId)}`;
}

export function shopProductDetailUrl(shopId: string, productId: string): string {
  return `${SHOP_PKG}/product-detail?shopId=${encodeURIComponent(shopId)}&productId=${encodeURIComponent(productId)}`;
}

export function shopCartUrl(shopId: string): string {
  return `${SHOP_PKG}/cart?shopId=${encodeURIComponent(shopId)}`;
}

/** 不传 shopId 时打开「全部订单」列表（与「我的」一致） */
export function shopOrdersUrl(shopId?: string | null): string {
  const id = shopId?.trim();
  if (id) return `${SHOP_PKG}/orders?shopId=${encodeURIComponent(id)}`;
  return `${SHOP_PKG}/orders`;
}
