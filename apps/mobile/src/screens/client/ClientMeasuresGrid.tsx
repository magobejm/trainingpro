import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import type { ClientMe } from '../../data/hooks/useClientMeQuery';
import { useUnitPreferences } from '../../store/client-preferences.store';
import { formatWeight } from '../../utils/units';
import { computeBmi, formatMetric } from './client-measures.helpers';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

type Props = { client: ClientMe };

export function MeasuresGrid({ client }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const { weightUnit } = useUnitPreferences();
  const bmi = computeBmi(client.heightCm, client.weightKg);

  return (
    <View style={styles.grid}>
      <MeasureCard label={t('client.measures.fields.height')} value={formatMetric(client.heightCm, 'cm')} />
      <MeasureCard
        label={t('client.measures.fields.weight')}
        value={formatWeight(client.weightKg, weightUnit, { fallback: '–' })}
      />
      <MeasureCard label={t('client.measures.fields.waist')} value={formatMetric(client.waistCm, 'cm')} />
      <MeasureCard label={t('client.measures.fields.hip')} value={formatMetric(client.hipCm, 'cm')} />
      <MeasureCard label={t('client.measures.fields.sex')} value={client.sex ?? '–'} />
      {bmi !== null ? <MeasureCard label={t('client.measures.fields.bmi')} value={formatMetric(bmi, '')} /> : null}
      <MeasureCard label={t('client.measures.fields.fcMax')} value={formatMetric(client.fcMax, 'bpm')} />
      <MeasureCard label={t('client.measures.fields.fcRest')} value={formatMetric(client.fcRest, 'bpm')} />
    </View>
  );
}

function MeasureCard(props: { label: string; value: string }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{props.label}</Text>
      <Text style={styles.value}>{props.value}</Text>
    </View>
  );
}

const createStyles = (t: MobileTheme) => ({
  card: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: t.radiusMd,
    borderWidth: 1,
    flex: 1,
    minWidth: '45%' as const,
    padding: 14,
  },
  grid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 10,
    paddingHorizontal: 16,
  },
  label: { color: t.textMuted, fontSize: 11, marginBottom: 4, textTransform: 'uppercase' as const },
  value: { color: t.textStrong, fontSize: 18, fontWeight: '700' as const },
});
