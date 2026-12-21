import React from 'react';
import { QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ActivityIndicator, Platform, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import './src/i18n';
import { useMeQuery } from './src/data/hooks/useMeQuery';
import { createQueryClient } from './src/data/query-client';
import { useNotificationNavigation } from './src/data/use-notification-navigation';
import { usePushRegistration } from './src/data/use-push-registration';
import { clearUserData, startSessionSync } from './src/data/session-sync';
import { handleUnauthorized, setLogoutCleanup } from './src/data/auth-service';
import { setUnauthorizedHandler } from './src/data/api-client';
import { warmupApi } from './src/data/api-warmup';
import { initialWindowMetrics, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ErrorBoundary } from './src/shell/ErrorBoundary';
import { startQueryPersistence } from './src/data/query-persistence';
import { ensureStartupTrace, markStartupStep } from './src/data/startup-metrics';
import { shouldHoldStartupSplash, useStartupPrefetch } from './src/data/startup-prefetch';
import { useRecoveryLinks } from './src/data/recovery-links';
import { useRefreshOnForeground } from './src/data/use-refresh-on-foreground';
import { mustChangePassword } from '@trainerpro/shared';
import { LoginScreen } from './src/screens/auth/LoginScreen';
import { MustChangePasswordScreen } from './src/screens/auth/MustChangePasswordScreen';
import { ResetPasswordScreen } from './src/screens/auth/ResetPasswordScreen';
import { RoleSelectScreen } from './src/screens/auth/RoleSelectScreen';
import { useAuthStore } from './src/store/auth.store';
import { usePasswordRecoveryStore } from './src/store/password-recovery.store';
import { AdminShell } from './src/shell/admin/AdminShell';
import { ClientShell } from './src/shell/client/ClientShell';
import { CoachShell } from './src/shell/coach/CoachShell';
import type { MobileTheme } from './src/theme/light';
import { overlaySafeAreaPadding } from './src/theme/safe-area';
import { MobileThemeProvider, useMobileTheme, useThemedStyles } from './src/theme/theme';

type AppRole = 'admin' | 'client' | 'coach';

const queryClient = createQueryClient();

export default function App(): React.JSX.Element {
  useSessionSync();
  React.useEffect(() => {
    void warmupApi();
  }, []);
  const [restoredUserId, setRestoredUserId] = React.useState<string | null | undefined>(undefined);
  return (
    <ErrorBoundary>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <MobileThemeProvider>
          <QueryClientProvider client={queryClient}>
            <PersistQueries onRestored={setRestoredUserId} />
            <MobileRoot restoredUserId={restoredUserId} />
          </QueryClientProvider>
        </MobileThemeProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

/** Restaura la caché guardada del usuario y avisa cuando está lista, para pintar con datos desde el primer momento. */
function PersistQueries(props: { onRestored: (userId: string | null) => void }): null {
  const userId = useAuthStore((state) => state.userId);
  const { onRestored } = props;
  React.useEffect(() => {
    if (!userId) {
      onRestored(null);
      return undefined;
    }
    ensureStartupTrace('warm_reopen');
    markStartupStep('cache_restore_start');
    const persistence = startQueryPersistence(queryClient, userId);
    let active = true;
    void persistence.restored.then(() => {
      if (active) onRestored(userId);
    });
    return () => {
      active = false;
      persistence.stop();
    };
  }, [onRestored, userId]);
  return null;
}

function useSessionSync(): void {
  React.useEffect(() => {
    setUnauthorizedHandler((token) => {
      void handleUnauthorized(token)
        .then((refreshed) =>
          refreshed ? queryClient.invalidateQueries({ predicate: (query) => query.state.status === 'error' }) : undefined,
        )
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

function MobileRoot(props: { restoredUserId: string | null | undefined }): React.JSX.Element {
  const accessToken = useAuthStore((state) => state.accessToken);
  const activeRole = useAuthStore((state) => state.activeRole);
  const roles = useAuthStore((state) => state.availableRoles);
  const status = useAuthStore((state) => state.status);
  const userId = useAuthStore((state) => state.userId);
  const recoveryPhase = usePasswordRecoveryStore((state) => state.phase);
  const queryClient = useQueryClient();
  const readyForPrefetch = Boolean(accessToken) && status !== 'restoring' && (!userId || props.restoredUserId === userId);
  const prefetchState = useStartupPrefetch(queryClient, readyForPrefetch);
  useRecoveryLinks();
  useRefreshOnForeground();
  useMeQuery();
  usePushRegistration();
  useNotificationNavigation();
  if (status === 'restoring' || (userId && props.restoredUserId !== userId)) {
    return <LoadingBody />;
  }
  if (recoveryPhase !== 'none') {
    return (
      <AuthSafeArea>
        <ResetPasswordScreen />
      </AuthSafeArea>
    );
  }
  if (!accessToken) {
    return (
      <AuthSafeArea>
        <LoginScreen />
      </AuthSafeArea>
    );
  }
  if (mustChangePassword(accessToken)) {
    return (
      <AuthSafeArea>
        <MustChangePasswordScreen />
      </AuthSafeArea>
    );
  }
  if (!hasResolvedRole(activeRole, roles)) {
    return (
      <AuthSafeArea>
        <RoleSelectScreen />
      </AuthSafeArea>
    );
  }
  const hasRoutineCache = activeRole === 'client' && Boolean(queryClient.getQueryData(['clients', 'me', 'routine']));
  if (
    shouldHoldStartupSplash({
      activeRole,
      hasRoutineCache,
      routineSettled: prefetchState.routineSettled,
      timedOut: prefetchState.timedOut,
    })
  ) {
    return <LoadingBody />;
  }
  return <RoleShell role={activeRole} />;
}

function AuthSafeArea(props: { children: React.ReactNode }): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const padding = overlaySafeAreaPadding(insets, Platform.OS, StatusBar.currentHeight);
  return <View style={[{ flex: 1 }, padding]}>{props.children}</View>;
}

function hasResolvedRole(activeRole: AppRole | null, roles: AppRole[]): activeRole is AppRole {
  if (!activeRole) {
    return false;
  }
  return roles.includes(activeRole);
}

function RoleShell(props: { role: AppRole }): React.JSX.Element {
  React.useEffect(() => {
    markStartupStep('shell_mount', { role: props.role });
  }, [props.role]);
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
