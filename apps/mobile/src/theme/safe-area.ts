export const BOTTOM_NAV_BASE_PADDING = 16;

export type SafeAreaEdges = {
  bottom: number;
  left: number;
  right: number;
  top: number;
};

/** Bottom bar gap plus the system navigation inset, including gesture and 3-button bars. */
export function bottomNavPaddingBottom(insetBottom: number): number {
  return BOTTOM_NAV_BASE_PADDING + Math.max(0, insetBottom);
}

/** Top inset with Android StatusBar.currentHeight fallback when opt-out or Fabric reports 0. */
export function resolveTopInset(insetTop: number, platformOs: string, statusBarHeight?: number | null): number {
  const safeTop = Math.max(0, insetTop);
  if (platformOs === 'android') {
    return Math.max(safeTop, Math.max(0, statusBarHeight ?? 0));
  }
  return safeTop;
}

/** Padding for top-level shells where BottomNav handles the bottom inset. */
export function shellSafeAreaPadding(
  insets: SafeAreaEdges,
  platformOs: string,
  statusBarHeight?: number | null,
): { paddingLeft: number; paddingRight: number; paddingTop: number } {
  return {
    paddingLeft: Math.max(0, insets.left),
    paddingRight: Math.max(0, insets.right),
    paddingTop: resolveTopInset(insets.top, platformOs, statusBarHeight),
  };
}

/** Padding for full-screen absolute overlays and screens without BottomNav. */
export function overlaySafeAreaPadding(
  insets: SafeAreaEdges,
  platformOs: string,
  statusBarHeight?: number | null,
): { paddingBottom: number; paddingLeft: number; paddingRight: number; paddingTop: number } {
  return {
    ...shellSafeAreaPadding(insets, platformOs, statusBarHeight),
    paddingBottom: Math.max(0, insets.bottom),
  };
}
