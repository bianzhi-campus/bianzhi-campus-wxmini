const STORAGE_KEY = "activeCampusId";

/** 与下单、首页展示共用：当前选中的校区 */
export function setActiveCampusId(campusId: string): void {
  const id = String(campusId ?? "").trim();
  if (!id) return;
  try {
    uni.setStorageSync(STORAGE_KEY, id);
  } catch {
    /* ignore */
  }
}

/**
 * 显式指定的学校 ID（可选）。
 * 优先级：启动参数 campusId / campus_id → 本地存储。
 * 若均为空，首页将按 campuses.sort_weight 在服务端取默认学校，无需配置校园 id。
 */
export function resolveCampusIdFromLaunchOptions(
  query: Record<string, string | undefined> | undefined
): string | null {
  const fromQuery = query?.campusId?.trim() || query?.campus_id?.trim();
  if (fromQuery) {
    try {
      uni.setStorageSync(STORAGE_KEY, fromQuery);
    } catch {
      /* ignore */
    }
    return fromQuery;
  }

  try {
    const stored = String(uni.getStorageSync(STORAGE_KEY) ?? "").trim();
    if (stored) return stored;
  } catch {
    /* ignore */
  }

  return null;
}

export function getStoredCampusId(): string | null {
  try {
    const s = String(uni.getStorageSync(STORAGE_KEY) ?? "").trim();
    return s || null;
  } catch {
    return null;
  }
}
