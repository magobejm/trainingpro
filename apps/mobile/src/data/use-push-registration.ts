import React from 'react';
import { Platform } from 'react-native';
import { useAuthStore } from '../store/auth.store';
import { useClientPreferencesStore } from '../store/client-preferences.store';

export type PushToggleOutcome = 'enabled' | 'disabled' | 'denied' | 'web';

export function usePushRegistration(): void {
  const accessToken = useAuthStore((state) => state.accessToken);
  const activeRole = useAuthStore((state) => state.activeRole);
  const roles = useAuthStore((state) => state.availableRoles);
  const pushEnabled = useClientPreferencesStore((state) => state.pushNotificationsEnabled);
  const roleKey = roles.join(',');
  React.useEffect(() => {
    if (Platform.OS === 'web' || !accessToken || !pushEnabled) {
      return undefined;
    }
    if (activeRole !== 'coach' && activeRole !== 'client') {
      return undefined;
    }
    if (!roleKey.split(',').includes(activeRole)) {
      return undefined;
    }
    let cancelled = false;
    void import('./push-registration')
      .then((mod) => {
        if (cancelled) {
          return undefined;
        }
        return mod.registerPushToken({ accessToken, activeRole });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [accessToken, activeRole, pushEnabled, roleKey]);
}

export async function toggleDevicePushNotifications(
  enabled: boolean,
  auth: { accessToken: string; activeRole: 'client' | 'coach' },
): Promise<PushToggleOutcome> {
  if (Platform.OS === 'web') {
    return 'web';
  }
  const pushMod = await import('./push-registration');
  if (!enabled) {
    useClientPreferencesStore.getState().setPushNotificationsEnabled(false);
    await pushMod.unregisterPushToken(auth).catch(() => undefined);
    return 'disabled';
  }
  const granted = await pushMod.ensurePermission();
  if (!granted) {
    const notifications = await import('expo-notifications');
    const current = await notifications.getPermissionsAsync();
    if (!current.granted) {
      useClientPreferencesStore.getState().setPushNotificationsEnabled(false);
      return 'denied';
    }
  }
  useClientPreferencesStore.getState().setPushNotificationsEnabled(true);
  await pushMod.registerPushToken(auth).catch(() => undefined);
  return 'enabled';
}
