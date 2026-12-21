import React from 'react';
import { sessionOutcome } from '@trainerpro/shared';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import '../../i18n';
import { useSessionQuery, type SessionItem } from '../../data/hooks/useTodaySession';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import { formatCoachSessionDates } from './coach-home-day';

type Props = {
  sessionId: string;
};

export function CoachSessionDetailScreen(props: Props): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const query = useSessionQuery(props.sessionId);
  if (query.isLoading) {
    return <ActivityIndicator color={theme.accentText} />;
  }
  if (!query.data) {
    return <Text style={styles.error}>{t('coach.notice.loadError')}</Text>;
  }
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.page}>
      <Text style={styles.title}>{t('coach.notice.sessionTitle')}</Text>
      <Text style={styles.status}>
        {formatCoachSessionDates(query.data.sessionDate, query.data.originDate).session}
        {' · '}
        {t('training.outcome.' + (query.data.outcome ?? sessionOutcome(query.data)))}
      </Text>
      {query.data.originDate ? (
        <Text style={styles.status}>
          {t('training.originDate')}
          {': '}
          {formatCoachSessionDates(query.data.sessionDate, query.data.originDate).origin}
        </Text>
      ) : null}
      {query.data.skipReason ? <Text style={styles.status}>{query.data.skipReason}</Text> : null}
      {renderItems(query.data.items, t('coach.notice.sessionEmpty'), styles)}
    </ScrollView>
  );
}

function renderItems(items: SessionItem[], empty: string, styles: ReturnType<typeof createStyles>): React.JSX.Element {
  if (items.length === 0) {
    return <Text style={styles.empty}>{empty}</Text>;
  }
  return (
    <View style={styles.list}>
      {items.map((item) => (
        <Text key={item.id} style={styles.item}>
          {item.displayName}
        </Text>
      ))}
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    empty: { color: t.textMuted, fontSize: 14 },
    error: { color: t.error, fontSize: 14, padding: 18 },
    item: { color: t.text, fontSize: 15, fontWeight: '700' },
    list: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: 14,
      borderWidth: 1,
      gap: 8,
      padding: 12,
    },
    page: { gap: 12, padding: 18 },
    scroll: { backgroundColor: t.bgSoft, flex: 1 },
    status: { color: t.textMuted, fontSize: 14 },
    title: { color: t.textStrong, fontSize: 22, fontWeight: '800' },
  });
}
