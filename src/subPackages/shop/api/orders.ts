import { shopMpRequestJson } from "./http";

export type UserOrderRow = {
  id: string;
  pay_amount: string;
  created_at: string;
  shop_id: string;
  shop_name: string;
  shop_orders: Array<{
    id: string;
    pay_status: string;
    ship_status: string;
    settle_amount: string | null;
  }>;
};

/** 不传 shopId 时拉取当前用户全部线上订单（跨店铺） */
export async function fetchUserOrders(shopId?: string | null): Promise<UserOrderRow[]> {
  const id = shopId?.trim();
  return shopMpRequestJson<UserOrderRow[]>("/api/mp/shop/orders", {
    method: "GET",
    query: id ? { shopId: id } : undefined,
  });
}

/** @deprecated 使用 fetchUserOrders(shopId) */
export async function fetchUserOrdersForShop(shopId: string): Promise<UserOrderRow[]> {
  return fetchUserOrders(shopId);
}
