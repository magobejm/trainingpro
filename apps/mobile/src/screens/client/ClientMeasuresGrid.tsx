import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import type { ClientMe } from '../../data/hooks/useClientMeQuery';
import { useUnitPreferences } from '../../store/client-preferences.store';
import { getCurrentLocale } from '../../i18n/locale';
import { formatWeight } from '../../utils/units';
import { clientDecimalSeparator } from './client-display-format';
import { computeBmi, formatMetric } from './client-measures.helpers';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

type Props = { client: ClientMe; onAddHeight?: () => void };

export function MeasuresGrid({ client, onAddHeight }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const { weightUnit } = useUnitPreferences();
  const bmi = computeBmi(client.heightCm, client.weightKg);

  return (
    <View style={styles.grid}>
      {client.heightCm == null ? (
        <View style={styles.card} testID={'measures-height-empty'}>
          <Text style={styles.label}>{t('client.measures.fields.height')}</Text>
          <Text style={styles.missingText}>{t('mobile.client.profile.heightMissing')}</Text>
          {onAddHeight ? (
            <Pressable accessibilityRole={'button'} onPress={onAddHeight} style={styles.addBtn}>
              <Text style={styles.addBtnText}>{t('mobile.client.profile.addHeight')}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <MeasureCard label={t('client.measures.fields.height')} value={formatMetric(client.heightCm, 'cm')} />
      )}
      <MeasureCard
        label={t('client.measures.fields.weight')}
        value={formatWeight(client.weightKg, weightUnit, {
          fallback: '–',
          separator: clientDecimalSeparator(getCurrentLocale()),
        })}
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
  addBtn: {
    alignSelf: 'flex-start' as const,
    backgroundColor: t.accentSoft,
    borderRadius: t.radiusFull,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  addBtnText: { color: t.accentText, fontSize: 11, fontWeight: '700' as const },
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
  missingText: { color: t.textMuted, fontSize: 13, fontWeight: '600' as const },
  value: { color: t.textStrong, fontSize: 18, fontWeight: '700' as const },
});
