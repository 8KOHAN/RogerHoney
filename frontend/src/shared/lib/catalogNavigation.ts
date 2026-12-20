export interface CatalogNavigationState {
  catalogReturnTo?: string;
  catalogLocationKey?: string;
  restoreCatalogScroll?: boolean;
  catalogScrollY?: number;
  catalogCurrentPage?: number;
}

export interface CatalogScrollSnapshot {
  locationKey: string;
  url: string;
  scrollY: number;
  currentPage: number;
  updatedAt: number;
}

const CATALOG_SCROLL_STORAGE_PREFIX = "roger-honey:catalog-scroll-position:";
const CATALOG_SCROLL_MAX_AGE = 30 * 60 * 1000;

function getStorageKey(locationKey: string): string {
  return `${CATALOG_SCROLL_STORAGE_PREFIX}${locationKey}`;
}

export function saveCatalogScroll(
  locationKey: string,
  url: string,
  scrollY = window.scrollY,
  currentPage = 1,
): void {
  try {
    const snapshot: CatalogScrollSnapshot = {
      locationKey,
      url,
      scrollY: Math.max(0, scrollY),
      currentPage: Math.max(1, Math.floor(currentPage)),
      updatedAt: Date.now(),
    };
    window.sessionStorage.setItem(getStorageKey(locationKey), JSON.stringify(snapshot));
  } catch {
    // Scroll restoration is an enhancement; navigation should still work if storage is unavailable.
  }
}

export function getSavedCatalogScroll(locationKey: string, url: string): CatalogScrollSnapshot | null {
  try {
    const serialized = window.sessionStorage.getItem(getStorageKey(locationKey));
    if (!serialized) return null;

    const snapshot = JSON.parse(serialized) as Partial<CatalogScrollSnapshot>;
    const age = typeof snapshot.updatedAt === "number" ? Date.now() - snapshot.updatedAt : Number.NaN;
    const isValid =
      snapshot.locationKey === locationKey &&
      snapshot.url === url &&
      typeof snapshot.scrollY === "number" &&
      Number.isFinite(snapshot.scrollY) &&
      Number.isFinite(age) &&
      age >= 0 &&
      age <= CATALOG_SCROLL_MAX_AGE;

    if (!isValid) return null;

    return {
      locationKey,
      url,
      scrollY: Math.max(0, snapshot.scrollY as number),
      currentPage: typeof snapshot.currentPage === "number" &&
        Number.isInteger(snapshot.currentPage) && snapshot.currentPage > 0
        ? snapshot.currentPage
        : 1,
      updatedAt: snapshot.updatedAt as number,
    };
  } catch {
    return null;
  }
}

export function isCatalogPath(url: string): boolean {
  try {
    const parsedUrl = new URL(url, window.location.origin);
    return parsedUrl.origin === window.location.origin && parsedUrl.pathname === "/products/";
  } catch {
    return false;
  }
}
