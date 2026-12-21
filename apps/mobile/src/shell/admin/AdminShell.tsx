import { ToastProvider } from '@trainerpro/ui';
import React from 'react';
import { Platform, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../store/auth.store';
import { BottomNav } from '../../theme/primitives';
import { shellSafeAreaPadding } from '../../theme/safe-area';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { AdminCoachesScreen } from './AdminCoachesScreen';
import { AdminSubscriptionScreen } from './AdminSubscriptionScreen';
import { ChangePasswordScreen } from '../../screens/auth/ChangePasswordScreen';

type AdminTab = 'coaches' | 'password' | 'subscription';

export function AdminShell(): React.JSX.Element {
  const userId = useAuthStore((state) => state.userId);
  return (
    <ToastProvider dismissLabel={'×'}>
      <AdminWorkspace key={userId ?? 'signed-out'} />
    </ToastProvider>
  );
}

function AdminWorkspace(): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const [tab, setTab] = React.useState<AdminTab>('coaches');
  const rootPadding = shellSafeAreaPadding(useSafeAreaInsets(), Platform.OS, StatusBar.currentHeight);
  return (
    <View style={[styles.root, rootPadding]}>
      <View style={styles.body}>
        {tab === 'coaches' ? (
          <AdminCoachesScreen />
        ) : tab === 'password' ? (
          <ChangePasswordScreen />
        ) : (
          <AdminSubscriptionScreen />
        )}
      </View>
      <BottomNav<AdminTab>
        active={tab}
        items={[
          { icon: <Text style={styles.icon}>{'♧'}</Text>, id: 'coaches' },
          { icon: <Text style={styles.icon}>{'▦'}</Text>, id: 'subscription' },
          { icon: <Text style={styles.icon}>{'🔒'}</Text>, id: 'password' },
        ]}
        labels={{
          coaches: t('mobile.admin.tab.coaches'),
          password: t('mobile.admin.tab.password'),
          subscription: t('mobile.admin.tab.subscription'),
        }}
        onChange={setTab}
      />
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    body: { flex: 1, minHeight: 0 },
    icon: { color: t.accentText, fontSize: 24 },
    root: {
      backgroundColor: t.bgSoft,
      flex: 1,
    },
  });
}
