import { scrollDeltaToReveal } from '../scroll-delta';

describe('scrollDeltaToReveal', () => {
  const viewport = 400;

  it('does not move when the field is already inside the visible area', () => {
    expect(scrollDeltaToReveal(220, 48, 100, viewport)).toBe(0);
  });

  it('scrolls down only as far as the covered field needs', () => {
    expect(scrollDeltaToReveal(520, 48, 100, viewport)).toBe(92);
  });

  it('scrolls up only when the field is above the visible area', () => {
    expect(scrollDeltaToReveal(40, 48, 200, viewport)).toBe(-184);
  });
});
