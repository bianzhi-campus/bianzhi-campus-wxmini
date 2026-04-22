/** 与站点后台 / Hasura 注释一致 */

export type HomeLinkType = "none" | "shop" | "mini_page" | "h5";

export type HomeLinkConfig = {
  type?: string;
  shop_id?: string;
  path?: string;
  query?: Record<string, unknown>;
  url?: string;
};

export type CarouselItem = {
  image_url: string;
  title?: string;
  sort_order?: number;
  link?: HomeLinkConfig;
};

export type QuickNavItem = {
  title: string;
  icon_url: string;
  sort_order?: number;
  link?: HomeLinkConfig;
};

function asArray(raw: unknown): unknown[] {
  if (raw == null) return [];
  return Array.isArray(raw) ? raw : [];
}

function numOrder(n: unknown): number {
  const x = Number(n);
  return Number.isFinite(x) ? x : 0;
}

export function parseCarouselItems(raw: unknown): CarouselItem[] {
  return asArray(raw)
    .map((x) => {
      const o = x && typeof x === "object" && !Array.isArray(x) ? (x as Record<string, unknown>) : {};
      const image_url = String(o.image_url ?? "").trim();
      const title = String(o.title ?? "").trim();
      const link = o.link && typeof o.link === "object" && !Array.isArray(o.link) ? (o.link as HomeLinkConfig) : undefined;
      return {
        image_url,
        title,
        sort_order: numOrder(o.sort_order),
        link,
      };
    })
    .filter((x) => x.image_url.length > 0)
    .sort((a, b) => numOrder(b.sort_order) - numOrder(a.sort_order));
}

export function parseQuickNavItems(raw: unknown): QuickNavItem[] {
  return asArray(raw)
    .map((x) => {
      const o = x && typeof x === "object" && !Array.isArray(x) ? (x as Record<string, unknown>) : {};
      const title = String(o.title ?? "").trim();
      const icon_url = String(o.icon_url ?? "").trim();
      const link = o.link && typeof o.link === "object" && !Array.isArray(o.link) ? (o.link as HomeLinkConfig) : undefined;
      return {
        title,
        icon_url,
        sort_order: numOrder(o.sort_order),
        link,
      };
    })
    .filter((x) => x.title.length > 0 && x.icon_url.length > 0)
    .sort((a, b) => numOrder(b.sort_order) - numOrder(a.sort_order));
}
