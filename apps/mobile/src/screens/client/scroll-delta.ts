/** Space kept between the focused field and the edge of the visible area. */
export const FIELD_SCROLL_GAP = 24;

/**
 * How far to move the scroll offset so the focused field stays inside the
 * viewport. Zero means the field is already visible, so a cell change must
 * not drag the list toward the previous set.
 */
export function scrollDeltaToReveal(
  inputTop: number,
  inputHeight: number,
  offsetY: number,
  viewportHeight: number,
): number {
  const inputBottom = inputTop + inputHeight;
  const visibleBottom = offsetY + viewportHeight;
  if (inputBottom + FIELD_SCROLL_GAP > visibleBottom) {
    return inputBottom + FIELD_SCROLL_GAP - visibleBottom;
  }
  if (inputTop < offsetY + FIELD_SCROLL_GAP) {
    return inputTop - (offsetY + FIELD_SCROLL_GAP);
  }
  return 0;
}
