import type { ExerciseBlockType } from '@trainerpro/shared';
import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import type { ExerciseHistoryEntry } from '../../data/hooks/useTodaySession';
import { useExerciseHistoryQuery } from '../../data/hooks/useTodaySession';
import { useUnitPreferences } from '../../store/client-preferences.store';
import { overlaySafeAreaPadding } from '../../theme/safe-area';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import { useSessionStyles } from '../../theme/sessionStyles';
import { historyCell, historyColumns, historyDate } from './exercise-history.utils';

type PreviousDaysOverlayProps = {
  sourceExerciseId: null | string;
  sessionId: string;
  exerciseName: string;
  exerciseType: ExerciseBlockType;
  visible: boolean;
  onClose: () => void;
};

export function PreviousDaysOverlay(props: PreviousDaysOverlayProps): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const session = useSessionStyles();
  const styles = useThemedStyles(createStyles);
  const query = useExerciseHistoryQuery(props.sourceExerciseId, props.sessionId, props.visible);
  const safePadding = overlaySafeAreaPadding(useSafeAreaInsets(), Platform.OS, StatusBar.currentHeight);
  return (
    <Modal visible={props.visible} animationType={'slide'} onRequestClose={props.onClose}>
      <View style={[styles.container, safePadding]}>
        <View style={styles.header}>
          <Pressable
            accessibilityLabel={t('mobile.client.history.close')}
            accessibilityRole={'button'}
            style={session.backBtn}
            onPress={props.onClose}
          >
            <Text style={session.backArrow}>{'←'}</Text>
          </Pressable>
          <View style={styles.heading}>
            <Text style={styles.title}>{t('mobile.client.exercise.previousDays')}</Text>
            <Text style={styles.subtitle}>{props.exerciseName}</Text>
          </View>
        </View>
        {query.isLoading ? (
          <View style={styles.centered}>
            <ActivityIndicator color={theme.accentText} />
          </View>
        ) : query.isError ? (
          <View style={styles.centered}>
            <Text style={styles.empty}>{t('mobile.client.history.error')}</Text>
            <Pressable accessibilityRole={'button'} onPress={() => void query.refetch()} style={styles.retry}>
              <Text style={styles.retryText}>{t('mobile.client.sync.retry')}</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={query.data ?? []}
            keyExtractor={(entry: ExerciseHistoryEntry) => entry.sessionId}
            contentContainerStyle={styles.list}
            ListHeaderComponent={<Text style={styles.hint}>{t('mobile.client.history.hint')}</Text>}
            ListEmptyComponent={<Text style={styles.empty}>{t('client.wizard.noHistory')}</Text>}
            renderItem={({ item }) => <HistoryCard entry={item} exerciseType={props.exerciseType} />}
          />
        )}
      </View>
    </Modal>
  );
}

function HistoryCard({
  entry,
  exerciseType,
}: {
  entry: ExerciseHistoryEntry;
  exerciseType: ExerciseBlockType;
}): React.JSX.Element {
  const { t, i18n } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const units = useUnitPreferences();
  const columns = historyColumns(entry.sets, exerciseType, units);
  const itemIds = [...new Set(entry.sets.map((set) => set.itemId))];
  const multipleItems = itemIds.length > 1;
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.date}>
          {historyDate(entry.sessionDate, i18n.language)}
          {entry.outcome ? ' · ' + t('training.outcome.' + entry.outcome) : ''}
        </Text>
        <Text style={styles.count}>{t('mobile.client.history.setCount', { count: entry.sets.length })}</Text>
      </View>
      {entry.originDate ? (
        <Text style={styles.cardHint}>
          {t('training.originDate')}
          {': '}
          {historyDate(entry.originDate, i18n.language)}
        </Text>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator nestedScrollEnabled>
        <View>
          <View style={[styles.tableRow, styles.tableHeader]}>
            <Text style={[styles.cell, styles.seriesCell, styles.columnTitle]}>{t('mobile.client.history.set')}</Text>
            {columns.map((column) => (
              <Text key={column.key} style={[styles.cell, styles.columnTitle]}>
                {t(`mobile.client.history.${column.label}`)}
                {column.unit ? ` (${column.unit})` : ''}
              </Text>
            ))}
          </View>
          {entry.sets.map((set, index) => (
            <View key={`${set.itemId}:${set.setIndex}`} style={[styles.tableRow, index % 2 === 1 && styles.alternateRow]}>
              <Text style={[styles.cell, styles.seriesCell, styles.seriesNumber]}>
                {multipleItems ? `${itemIds.indexOf(set.itemId) + 1} · ${set.setIndex}` : set.setIndex}
              </Text>
              {columns.map((column) => (
                <Text key={column.key} style={styles.cell}>
                  {historyCell(set[column.key], column.key, exerciseType, units)}
                </Text>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
      {multipleItems ? <Text style={styles.cardHint}>{t('mobile.client.history.repeated')}</Text> : null}
      {columns.length > 3 ? <Text style={styles.cardHint}>{t('mobile.client.history.scroll')}</Text> : null}
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    container: { backgroundColor: t.bgSoft, flex: 1 },
    header: {
      alignItems: 'center',
      borderBottomColor: t.border,
      borderBottomWidth: 1,
      flexDirection: 'row',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    heading: { flex: 1, gap: 4 },
    title: { color: t.textStrong, fontSize: 18, fontWeight: '800' },
    subtitle: { color: t.textMuted, fontSize: 14 },
    centered: { alignItems: 'center', flex: 1, justifyContent: 'center', padding: 24, gap: 16 },
    empty: { color: t.textMuted, fontSize: 16 },
    list: { padding: 16, paddingBottom: 32, gap: 16 },
    hint: { color: t.textMuted, fontSize: 13, lineHeight: 19 },
    card: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusLg,
      borderWidth: 1,
      overflow: 'hidden',
    },
    cardHeader: {
      padding: 14,
      backgroundColor: t.accentSoft,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
    },
    date: { color: t.textStrong, fontSize: 16, fontWeight: '800' },
    count: { color: t.accentText, fontSize: 12, fontWeight: '700' },
    tableRow: { flexDirection: 'row', alignItems: 'stretch' },
    tableHeader: { borderBottomColor: t.border, borderBottomWidth: 1 },
    columnTitle: { color: t.textMuted, fontWeight: '700', fontSize: 11 },
    cell: { color: t.textStrong, width: 82, textAlign: 'center', paddingHorizontal: 6, paddingVertical: 12, fontSize: 14 },
    seriesCell: { width: 62 },
    seriesNumber: { fontWeight: '700', color: t.accentText },
    alternateRow: { backgroundColor: t.bgSoft },
    cardHint: { color: t.textMuted, paddingHorizontal: 12, paddingVertical: 8, fontSize: 11 },
    retry: { backgroundColor: t.accentSoft, borderRadius: t.radiusMd, padding: 12 },
    retryText: { color: t.accentText, fontWeight: '700' },
  });
}
