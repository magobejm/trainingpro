import { Easing, Platform } from 'react-native';
import { SLIDE_MS } from './client-shell.constants';

export function overlaySlideAnimation(toValue: number): {
  duration: number;
  easing: (value: number) => number;
  toValue: number;
  useNativeDriver: boolean;
} {
  return {
    duration: SLIDE_MS,
    easing: Easing.out(Easing.cubic),
    toValue,
    useNativeDriver: Platform.OS !== 'web',
  };
}
