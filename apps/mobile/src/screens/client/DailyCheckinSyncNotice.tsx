import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../store/auth.store';
import { useDailyCheckinStore } from '../../store/daily-checkin.store';
import { requestDailyCheckinFlush } from '../../data/offline/daily-checkin-sync';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

const LIVE_REGION = 'polite' as const;

export function DailyCheckinSyncNotice(): React.JSX.Element | null {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const userId = useAuthStore((state) => state.userId);
  const pending = useDailyCheckinStore((state) => state.pending);
  const count = Object.values(pending).filter((entry) => entry.userId === userId).length;
  if (!count) return null;
  return (
    <View accessibilityLiveRegion={LIVE_REGION} style={styles.notice}>
      <Text style={styles.text}>{t('mobile.client.checkin.pendingCount', { count })}</Text>
      <Pressable accessibilityRole="button" onPress={() => void requestDailyCheckinFlush()} style={styles.retry}>
        <Text style={styles.text}>{t('mobile.client.checkin.retry')}</Text>
      </Pressable>
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    notice: { marginHorizontal: 16, padding: 12, borderRadius: t.radiusSm, backgroundColor: t.accentSoft },
    text: { color: t.text, fontSize: 14 },
    retry: { alignSelf: 'flex-start', paddingVertical: 10, paddingRight: 16 },
  });
}
