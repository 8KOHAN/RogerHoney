export interface CatalogNavigationState {
  catalogReturnTo?: string;
  restoreCatalogScroll?: boolean;
  catalogScrollY?: number;
}

interface CatalogScrollSnapshot {
  url: string;
  scrollY: number;
  updatedAt: number;
}

const CATALOG_SCROLL_STORAGE_KEY = "roger-honey:catalog-scroll-position";
const CATALOG_SCROLL_MAX_AGE = 30 * 60 * 1000;

export function saveCatalogScroll(url: string, scrollY = window.scrollY): void {
  try {
    const snapshot: CatalogScrollSnapshot = {
      url,
      scrollY: Math.max(0, scrollY),
      updatedAt: Date.now(),
    };
    window.sessionStorage.setItem(CATALOG_SCROLL_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Scroll restoration is an enhancement; navigation should still work if storage is unavailable.
  }
}

export function getSavedCatalogScroll(url: string): CatalogScrollSnapshot | null {
  try {
    const serialized = window.sessionStorage.getItem(CATALOG_SCROLL_STORAGE_KEY);
    if (!serialized) return null;

    const snapshot = JSON.parse(serialized) as Partial<CatalogScrollSnapshot>;
    const isValid =
      snapshot.url === url &&
      typeof snapshot.scrollY === "number" &&
      Number.isFinite(snapshot.scrollY) &&
      typeof snapshot.updatedAt === "number" &&
      Date.now() - snapshot.updatedAt <= CATALOG_SCROLL_MAX_AGE;

    if (!isValid) return null;
    return snapshot as CatalogScrollSnapshot;
  } catch {
    return null;
  }
}

export function clearSavedCatalogScroll(): void {
  try {
    window.sessionStorage.removeItem(CATALOG_SCROLL_STORAGE_KEY);
  } catch {
    // Ignore storage failures; this must not interrupt the catalog.
  }
}

export function isCatalogPath(url: string): boolean {
  try {
    return new URL(url, window.location.origin).pathname === "/products/";
  } catch {
    return false;
  }
}
