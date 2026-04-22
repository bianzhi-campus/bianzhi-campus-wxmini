import { shopMpRequestJson } from "./http";

export const CART_TYPE_ONLINE = "online";

export type CartLine = {
  id: string;
  quantity: string;
  product_sku_product_skus: string;
  product_sku: {
    id: string;
    name: string;
    price: string;
    image_url: string | null;
    product: {
      id: string;
      name: string;
      cover_image_url: string | null;
    };
  };
};

export async function fetchShopCart(shopId: string): Promise<CartLine[]> {
  return shopMpRequestJson<CartLine[]>("/api/mp/shop/cart", {
    method: "GET",
    query: { shopId },
  });
}

export async function addToCart(shopId: string, skuId: string, addQty: number): Promise<void> {
  if (addQty < 1) return;
  await shopMpRequestJson<{ ok: boolean }>("/api/mp/shop/cart", {
    method: "POST",
    body: { shopId, skuId, addQty },
  });
}

export async function setCartLineQuantity(cartId: string, quantity: number): Promise<void> {
  await shopMpRequestJson<{ ok: boolean }>("/api/mp/shop/cart", {
    method: "PUT",
    body: { cartId, quantity },
  });
}

export async function removeCartLine(cartId: string): Promise<void> {
  await shopMpRequestJson<{ ok: boolean }>("/api/mp/shop/cart", {
    method: "DELETE",
    query: { cartId },
  });
}

export async function clearShopCart(shopId: string): Promise<void> {
  await shopMpRequestJson<{ ok: boolean }>("/api/mp/shop/cart", {
    method: "DELETE",
    query: { shopId },
  });
}
