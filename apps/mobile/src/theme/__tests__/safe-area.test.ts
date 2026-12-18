import { bottomNavPaddingBottom } from '../safe-area';

describe('bottomNavPaddingBottom', () => {
  it('keeps the current gap when the system bar inset is zero', () => {
    expect(bottomNavPaddingBottom(0)).toBe(16);
  });

  it('adds the system navigation inset under the bottom bar', () => {
    expect(bottomNavPaddingBottom(48)).toBe(64);
  });
});
