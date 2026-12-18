import * as Sentry from '@sentry/react-native';
import Constants from 'expo-constants';

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN?.trim();
const development = typeof __DEV__ !== 'undefined' && __DEV__;
const version = Constants.expoConfig?.version ?? '0.0.0';

if (dsn) {
  Sentry.init({
    dsn,
    environment: development ? 'development' : 'production',
    integrations: [Sentry.mobileReplayIntegration()],
    release: `trainerpro-mobile@${version}`,
    replaysOnErrorSampleRate: 1,
    replaysSessionSampleRate: 0,
    sendDefaultPii: false,
    tracesSampleRate: development ? 1 : 0.1,
  });
}
