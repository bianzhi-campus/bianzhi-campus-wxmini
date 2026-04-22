import client from "@/config-lib/graphql-client";
import type { CarouselItem, QuickNavItem } from "@/utils/home-page-config";
import { parseCarouselItems, parseQuickNavItems } from "@/utils/home-page-config";

export type CampusHomePayload = {
  id: string;
  name: string;
  carousel: CarouselItem[];
  quickNav: QuickNavItem[];
};

export type CampusPickerItem = {
  id: string;
  name: string;
};

/** 校区列表（切换学校用），与首页默认排序一致 */
export async function fetchCampusPickerList(): Promise<CampusPickerItem[]> {
  const query = `
    query CampusPickerList {
      campuses(order_by: [{ sort_weight: desc }, { id: asc }]) {
        id
        name
      }
    }
  `;
  const result = await client.execute<{
    campuses: Array<{ id: string; name: string }>;
  }>({ query });
  return result.campuses.map((r) => ({ id: String(r.id), name: r.name }));
}

/**
 * 未指定学校时：按 sort_weight 降序取第一条（与 schema 注释「越大越前」一致），再按 id 升序稳定排序。
 */
export async function fetchCampusHomePageFirstBySortWeight(): Promise<CampusHomePayload | null> {
  const query = `
    query CampusHomePageDefault {
      campuses(
        order_by: [{ sort_weight: desc }, { id: asc }]
        limit: 1
      ) {
        id
        name
        home_page_carousel_config
        home_page_quick_nav_config
      }
    }
  `;

  const result = await client.execute<{
    campuses: Array<{
      id: string;
      name: string;
      home_page_carousel_config: unknown;
      home_page_quick_nav_config: unknown;
    }>;
  }>({ query });

  const row = result.campuses[0];
  if (!row) return null;

  return {
    id: String(row.id),
    name: row.name,
    carousel: parseCarouselItems(row.home_page_carousel_config),
    quickNav: parseQuickNavItems(row.home_page_quick_nav_config),
  };
}

/**
 * 拉取指定学校首页配置（轮播 + 快捷入口）
 */
export async function fetchCampusHomePage(campusId: string): Promise<CampusHomePayload | null> {
  const query = `
    query CampusHomePage($id: bigint!) {
      campuses_by_pk(id: $id) {
        id
        name
        home_page_carousel_config
        home_page_quick_nav_config
      }
    }
  `;

  const result = await client.execute<{
    campuses_by_pk: {
      id: string;
      name: string;
      home_page_carousel_config: unknown;
      home_page_quick_nav_config: unknown;
    } | null;
  }>({
    query,
    variables: { id: campusId },
  });

  const row = result.campuses_by_pk;
  if (!row) return null;

  return {
    id: String(row.id),
    name: row.name,
    carousel: parseCarouselItems(row.home_page_carousel_config),
    quickNav: parseQuickNavItems(row.home_page_quick_nav_config),
  };
}

/** 有显式 campusId 则查该校，否则按 sort_weight 取默认学校 */
export async function fetchCampusHomePageResolved(
  explicitCampusId: string | null | undefined
): Promise<CampusHomePayload | null> {
  const id = explicitCampusId?.trim();
  if (id) return fetchCampusHomePage(id);
  return fetchCampusHomePageFirstBySortWeight();
}
