import client from "@/config-lib/graphql-client";

export type ShopBrief = {
  id: string;
  name: string;
  description: string | null;
};

/** 只读：直连 Hasura */
export async function fetchShopById(shopId: string): Promise<ShopBrief | null> {
  const query = `
    query ShopBrief($id: bigint!) {
      shops_by_pk(id: $id) {
        id
        name
        description
      }
    }
  `;
  const result = await client.execute<{
    shops_by_pk: { id: string; name: string; description: string | null } | null;
  }>({
    query,
    variables: { id: shopId },
  });
  const row = result.shops_by_pk;
  if (!row) return null;
  return { id: String(row.id), name: row.name, description: row.description ?? null };
}
