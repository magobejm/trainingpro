import React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import './src/i18n';
import { useMeQuery } from './src/data/hooks/useMeQuery';
import { createQueryClient } from './src/data/query-client';
import { useNotificationNavigation } from './src/data/use-notification-navigation';
import { usePushRegistration } from './src/data/use-push-registration';
import { clearUserData, startSessionSync } from './src/data/session-sync';
import { handleUnauthorized, setLogoutCleanup } from './src/data/auth-service';
import { setUnauthorizedHandler } from './src/data/api-client';
import { ErrorBoundary } from './src/shell/ErrorBoundary';
import { startQueryPersistence } from './src/data/query-persistence';
import { useRecoveryLinks } from './src/data/recovery-links';
import { LoginScreen } from './src/screens/auth/LoginScreen';
import { ResetPasswordScreen } from './src/screens/auth/ResetPasswordScreen';
import { RoleSelectScreen } from './src/screens/auth/RoleSelectScreen';
import { useAuthStore } from './src/store/auth.store';
import { usePasswordRecoveryStore } from './src/store/password-recovery.store';
import { AdminShell } from './src/shell/admin/AdminShell';
import { ClientShell } from './src/shell/client/ClientShell';
import { CoachShell } from './src/shell/coach/CoachShell';
import type { MobileTheme } from './src/theme/light';
import { MobileThemeProvider, useMobileTheme, useThemedStyles } from './src/theme/theme';

type AppRole = 'admin' | 'client' | 'coach';

const queryClient = createQueryClient();

export default function App(): React.JSX.Element {
  useSessionSync();
  return (
    <ErrorBoundary>
      <MobileThemeProvider>
        <QueryClientProvider client={queryClient}>
          <PersistQueries />
          <MobileRoot />
        </QueryClientProvider>
      </MobileThemeProvider>
    </ErrorBoundary>
  );
}

function PersistQueries(): null {
  const userId = useAuthStore((state) => state.userId);
  React.useEffect(() => {
    if (!userId) return undefined;
    return startQueryPersistence(queryClient, userId);
  }, [userId]);
  return null;
}

function useSessionSync(): void {
  React.useEffect(() => {
    setUnauthorizedHandler((token) => {
      void handleUnauthorized(token)
        .then((refreshed) => (refreshed ? queryClient.invalidateQueries() : undefined))
        .catch(() => undefined);
    });
    setLogoutCleanup(() => clearUserData(queryClient));
    let stopSync = (): void => undefined;
    let started = false;
    const start = (): void => {
      if (started) {
        return;
      }
      started = true;
      stopSync = startSessionSync(queryClient);
    };
    const unsubscribe = useAuthStore.persist.onFinishHydration(start);
    if (useAuthStore.persist.hasHydrated()) {
      start();
    }
    return () => {
      setUnauthorizedHandler(null);
      setLogoutCleanup(null);
      unsubscribe();
      stopSync();
    };
  }, []);
}

function MobileRoot(): React.JSX.Element {
  const accessToken = useAuthStore((state) => state.accessToken);
  const activeRole = useAuthStore((state) => state.activeRole);
  const roles = useAuthStore((state) => state.availableRoles);
  const status = useAuthStore((state) => state.status);
  const recoveryPhase = usePasswordRecoveryStore((state) => state.phase);
  useRecoveryLinks();
  useMeQuery();
  usePushRegistration();
  useNotificationNavigation();
  if (status === 'restoring') {
    return <LoadingBody />;
  }
  if (recoveryPhase !== 'none') {
    return <ResetPasswordScreen />;
  }
  if (!accessToken) {
    return <LoginScreen />;
  }
  if (!hasResolvedRole(activeRole, roles)) {
    return <RoleSelectScreen />;
  }
  return <RoleShell role={activeRole} />;
}

function hasResolvedRole(activeRole: AppRole | null, roles: AppRole[]): activeRole is AppRole {
  if (!activeRole) {
    return false;
  }
  return roles.includes(activeRole);
}

function RoleShell(props: { role: AppRole }): React.JSX.Element {
  if (props.role === 'client') {
    return <ClientShell />;
  }
  if (props.role === 'coach') {
    return <CoachShell />;
  }
  if (props.role === 'admin') {
    return <AdminShell />;
  }
  return <LoadingBody />;
}

function LoadingBody(): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createAppStyles);
  return (
    <View style={styles.loadingWrap}>
      <ActivityIndicator color={theme.accent} />
      <Text style={styles.loadingText}>{t('mobile.shell.loading')}</Text>
    </View>
  );
}

function createAppStyles(t: MobileTheme) {
  return StyleSheet.create({
    loadingText: {
      color: t.textMuted,
      fontSize: 13,
    },
    loadingWrap: {
      alignItems: 'center',
      backgroundColor: t.bgSoft,
      flex: 1,
      gap: 8,
      justifyContent: 'center',
    },
  });
}
