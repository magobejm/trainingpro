import { Platform } from 'react-native';
import { overlaySlideAnimation } from '../overlay-slide';

jest.mock('react-native', () => ({
  Easing: { cubic: 'cubic', out: (value: unknown) => value },
  Platform: { OS: 'android' },
}));

describe('overlaySlideAnimation', () => {
  it('drives the overlay slide on the native thread on Android', () => {
    expect(overlaySlideAnimation(0).useNativeDriver).toBe(true);
    expect(overlaySlideAnimation(390).toValue).toBe(390);
  });

  it('keeps the JS driver on web, where the native driver is unavailable', () => {
    (Platform as { OS: string }).OS = 'web';
    expect(overlaySlideAnimation(0).useNativeDriver).toBe(false);
  });
});
