import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { SessionItem } from '@trainerpro/shared';
import { useUnitPreferences } from '../../store/client-preferences.store';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { formatDistanceMeters } from '../../utils/units';

function sumDistance(values: Array<number | null | undefined>): number | null {
  const actual = values.filter((value): value is number => value != null && Number.isFinite(value));
  return actual.length ? actual.reduce((sum, value) => sum + value, 0) : null;
}

export function exerciseDistanceMeters(item: SessionItem): number | null {
  if (item.type === 'cardio') {
    const series = sumDistance(item.intervalLogs.map((row) => row.distanceDoneMeters));
    return series ?? item.distanceDoneMeters ?? null;
  }
  if (item.type === 'sport') return sumDistance(item.setLogs.map((row) => row.distanceDoneMeters));
  return null;
}

export function ExerciseDistanceHeader(props: { item: SessionItem }): React.JSX.Element | null {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const { distanceUnit } = useUnitPreferences();
  if (props.item.type !== 'sport') return null;
  const metres = exerciseDistanceMeters(props.item);
  const labelKey = distanceUnit === 'mi' ? 'mobile.client.history.distanceMi' : 'mobile.client.history.distanceKm';
  const formatted =
    metres == null ? '—' : distanceUnit === 'km' ? `${metres / 1000} km` : formatDistanceMeters(metres, 'mi');
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{t(labelKey)}</Text>
      <Text style={styles.label}>{formatted}</Text>
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    card: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      gap: 8,
      padding: 16,
    },
    label: { color: t.textStrong, fontWeight: '700' },
  });
}
