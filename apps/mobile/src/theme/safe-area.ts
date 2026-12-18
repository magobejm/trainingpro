export const BOTTOM_NAV_BASE_PADDING = 16;

/** Bottom bar gap plus the system navigation inset, including gesture and 3-button bars. */
export function bottomNavPaddingBottom(insetBottom: number): number {
  return BOTTOM_NAV_BASE_PADDING + Math.max(0, insetBottom);
}
