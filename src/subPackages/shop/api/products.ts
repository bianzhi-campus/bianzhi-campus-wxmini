import client from "@/config-lib/graphql-client";

export type ProductSkuRow = {
  id: string;
  name: string;
  price: string;
  price_unit: string | null;
  image_url: string | null;
  stock: string;
};

export type ProductListRow = {
  id: string;
  name: string;
  cover_image_url: string | null;
  product_skus: ProductSkuRow[];
};

/** 只读：直连 Hasura（anonymous 等只读角色） */
export async function fetchShopProducts(shopId: string): Promise<ProductListRow[]> {
  const query = `
    query ShopProducts($sid: bigint!) {
      products(
        where: { shop_shops: { _eq: $sid }, is_shelved: { _eq: true } }
        order_by: [{ sort_order: desc }, { id: desc }]
      ) {
        id
        name
        cover_image_url
        product_skus(
          where: { is_shelved: { _eq: true } }
          order_by: [{ sort_order: desc }, { id: asc }]
        ) {
          id
          name
          price
          price_unit
          image_url
          stock
        }
      }
    }
  `;
  const result = await client.execute<{
    products: Array<{
      id: string;
      name: string;
      cover_image_url: string | null;
      product_skus: Array<{
        id: string;
        name: string;
        price: unknown;
        price_unit: string | null;
        image_url: string | null;
        stock: string;
      }>;
    }>;
  }>({ query, variables: { sid: shopId } });

  return result.products.map((p) => ({
    id: String(p.id),
    name: p.name,
    cover_image_url: p.cover_image_url,
    product_skus: p.product_skus.map((s) => ({
      id: String(s.id),
      name: s.name,
      price: String(s.price),
      price_unit: s.price_unit,
      image_url: s.image_url,
      stock: String(s.stock),
    })),
  }));
}

export type ProductDetail = {
  id: string;
  name: string;
  cover_image_url: string | null;
  description: string | null;
  shop_shops: string;
  product_skus: ProductSkuRow[];
};

export async function fetchProductDetail(productId: string, shopId: string): Promise<ProductDetail | null> {
  const query = `
    query ProductDetail($id: bigint!) {
      products_by_pk(id: $id) {
        id
        name
        cover_image_url
        description
        shop_shops
        product_skus(
          where: { is_shelved: { _eq: true } }
          order_by: [{ sort_order: desc }, { id: asc }]
        ) {
          id
          name
          price
          price_unit
          image_url
          stock
        }
      }
    }
  `;
  const result = await client.execute<{
    products_by_pk: {
      id: string;
      name: string;
      cover_image_url: string | null;
      description: string | null;
      shop_shops: string;
      product_skus: Array<{
        id: string;
        name: string;
        price: unknown;
        price_unit: string | null;
        image_url: string | null;
        stock: string;
      }>;
    } | null;
  }>({ query, variables: { id: productId } });

  const row = result.products_by_pk;
  if (!row) return null;
  if (String(row.shop_shops) !== String(shopId)) return null;

  return {
    id: String(row.id),
    name: row.name,
    cover_image_url: row.cover_image_url,
    description: row.description,
    shop_shops: String(row.shop_shops),
    product_skus: row.product_skus.map((s) => ({
      id: String(s.id),
      name: s.name,
      price: String(s.price),
      price_unit: s.price_unit,
      image_url: s.image_url,
      stock: String(s.stock),
    })),
  };
}
