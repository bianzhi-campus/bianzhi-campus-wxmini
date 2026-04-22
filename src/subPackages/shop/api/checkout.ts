import { getCheckoutCampusId } from "@/utils/mp-session";
import { shopMpRequestJson } from "./http";

/**
 * 从当前购物车生成线上订单（待支付）、扣减库存、清空购物车（逻辑在后端执行）。
 */
export async function placeOrderFromCart(shopId: string): Promise<{ userOrderId: string }> {
  const campusId = getCheckoutCampusId();
  return shopMpRequestJson<{ userOrderId: string }>("/api/mp/shop/checkout", {
    method: "POST",
    body: {
      shopId,
      ...(campusId ? { campusId } : {}),
    },
  });
}
