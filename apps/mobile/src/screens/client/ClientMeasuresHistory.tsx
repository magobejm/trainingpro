import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { getCurrentLocale } from '../../i18n/locale';
import '../../i18n';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { useUnitPreferences } from '../../store/client-preferences.store';
import { kgToDisplayWeight, weightUnitLabel, type WeightUnit } from '../../utils/units';
import { formatClientDecimal, formatClientProgressDate } from './client-display-format';
import { formatDelta, previousMeasure, type MeasurementKey } from './client-measures.helpers';
import { useClientMeasurementsQuery, type ClientMeasurement } from './use-client-progress';

const FIELDS: MeasurementKey[] = ['weightKg', 'waistCm', 'hipCm', 'heightCm'];
const LABELS: Record<MeasurementKey, string> = {
  heightCm: 'client.measures.fields.height',
  hipCm: 'client.measures.fields.hip',
  waistCm: 'client.measures.fields.waist',
  weightKg: 'client.measures.fields.weight',
};

export function ClientMeasuresHistory(): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const { weightUnit } = useUnitPreferences();
  const query = useClientMeasurementsQuery();
  const items = query.data ?? [];
  return (
    <View style={styles.section}>
      <Text style={styles.title}>{t('client.measures.history.title')}</Text>
      {items.length === 0 ? <Text style={styles.empty}>{t('client.measures.history.empty')}</Text> : null}
      {items.map((item, index) => (
        <HistoryRow index={index} item={item} items={items} key={item.id} t={t} weightUnit={weightUnit} />
      ))}
    </View>
  );
}

function HistoryRow(props: {
  index: number;
  item: ClientMeasurement;
  items: ClientMeasurement[];
  t: (key: string) => string;
  weightUnit: WeightUnit;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  const author = props.t(
    props.item.recordedBy === 'client' ? 'client.measures.history.byClient' : 'client.measures.history.byCoach',
  );
  return (
    <View style={styles.row}>
      <Text style={styles.when}>{`${formatWhen(props.item.measuredAt || props.item.createdAt)} · ${author}`}</Text>
      <Text style={styles.values}>{fieldsLine(props.item, props.items, props.index, props.t, props.weightUnit)}</Text>
    </View>
  );
}

function fieldsLine(
  item: ClientMeasurement,
  items: ClientMeasurement[],
  index: number,
  t: (key: string) => string,
  weightUnit: WeightUnit,
): string {
  return FIELDS.flatMap((key) => {
    const value = item[key];
    if (typeof value !== 'number') return [];
    const prev = previousMeasure(items, index, key);
    if (key === 'weightKg') {
      const display = kgToDisplayWeight(value, weightUnit, 1);
      const prevDisplay = prev === null ? null : kgToDisplayWeight(prev, weightUnit, 1);
      const delta = formatDelta(display, prevDisplay);
      const label = `${t(LABELS[key])} ${display == null ? '—' : formatClientDecimal(display)} ${weightUnitLabel(weightUnit)}`;
      return [delta ? `${label} (${delta})` : label];
    }
    const delta = formatDelta(value, prev);
    const label = `${t(LABELS[key])} ${formatClientDecimal(value)}`;
    return [delta ? `${label} (${delta})` : label];
  }).join(' · ');
}

function formatWhen(iso: string): string {
  const formatted = formatClientProgressDate(iso, getCurrentLocale());
  return formatted.replace(/\s+\d{4}$/, '');
}

const createStyles = (t: MobileTheme) => ({
  empty: { color: t.textMuted, fontSize: 13, marginTop: 8 },
  row: { borderBottomColor: t.border, borderBottomWidth: 1, gap: 4, paddingVertical: 10 },
  section: { marginTop: 20, paddingHorizontal: 16 },
  title: { color: t.textMuted, fontSize: 12, fontWeight: '700' as const, textTransform: 'uppercase' as const },
  values: { color: t.text, fontSize: 14 },
  when: { color: t.textMuted, fontSize: 12 },
});
