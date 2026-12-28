export const APPAREL_SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "3XL"] as const;

/**
 * Standardized size comparator:
 * 1. Apparel sizes sorted strictly: XS, S, M, L, XL, XXL, 3XL
 * 2. Footwear (UK 6, UK 7, ... UK 12) and numeric waist/trouser sizes (28, 30, 32, ...) sorted numerically
 * 3. Everything else (e.g. "One size") cleanly sorted alphabetically after
 */
export function compareStandardSizes(a: string, b: string): number {
  const norm = (s: string) => s.trim().toUpperCase();
  const na = norm(a);
  const nb = norm(b);

  const ia = (APPAREL_SIZE_ORDER as readonly string[]).indexOf(na);
  const ib = (APPAREL_SIZE_ORDER as readonly string[]).indexOf(nb);
  if (ia !== -1 && ib !== -1) return ia - ib;
  if (ia !== -1) return -1;
  if (ib !== -1) return 1;

  const numA = na.match(/^(?:UK\s*)?(\d+(?:\.\d+)?)$/);
  const numB = nb.match(/^(?:UK\s*)?(\d+(?:\.\d+)?)$/);
  if (numA && numB) {
    return Number(numA[1]) - Number(numB[1]);
  }
  if (numA) return -1;
  if (numB) return 1;
  return na.localeCompare(nb);
}

export function sortSizes<T extends string>(sizes: T[]): T[] {
  return [...sizes].sort((a, b) => compareStandardSizes(a, b));
}
