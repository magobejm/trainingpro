import { ToastProvider } from '@trainerpro/ui';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../store/auth.store';
import { BottomNav } from '../../theme/primitives';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { AdminCoachesScreen } from './AdminCoachesScreen';
import { AdminSubscriptionScreen } from './AdminSubscriptionScreen';

type AdminTab = 'coaches' | 'subscription';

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
  return (
    <SafeAreaView edges={['top', 'right', 'left']} style={styles.root}>
      <View style={styles.body}>{tab === 'coaches' ? <AdminCoachesScreen /> : <AdminSubscriptionScreen />}</View>
      <BottomNav<AdminTab>
        active={tab}
        items={[
          { icon: <Text style={styles.icon}>{'♧'}</Text>, id: 'coaches' },
          { icon: <Text style={styles.icon}>{'▦'}</Text>, id: 'subscription' },
        ]}
        labels={{ coaches: t('mobile.admin.tab.coaches'), subscription: t('mobile.admin.tab.subscription') }}
        onChange={setTab}
      />
    </SafeAreaView>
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
