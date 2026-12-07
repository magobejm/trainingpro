import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import { getTypeBadge, type TypeCount } from './client-planning.helpers';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';

type Props = {
  counts: TypeCount[];
  total: number;
};

export function TypeDistribution({ counts, total }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const { isDark } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  if (total === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>{t('client.planning.typeDistribution')}</Text>
        <Text style={styles.empty}>{t('client.planning.noExercises')}</Text>
      </View>
    );
  }
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('client.planning.typeDistribution')}</Text>
      <View style={styles.bar}>
        {counts.map((tc) => {
          const tone = getTypeBadge(tc.type, isDark);
          return <View key={tc.type} style={[styles.barSegment, { backgroundColor: tone.text, flex: tc.count }]} />;
        })}
      </View>
      <View style={styles.legend}>
        {counts.map((tc) => {
          const tone = getTypeBadge(tc.type, isDark);
          return (
            <View key={tc.type} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: tone.text }]} />
              <Text style={styles.legendText}>{`${tone.label} · ${String(tc.count)}`}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const createStyles = (t: MobileTheme) => ({
  bar: {
    borderRadius: 6,
    flexDirection: 'row' as const,
    height: 10,
    marginVertical: 8,
    overflow: 'hidden' as const,
  },
  barSegment: { height: '100%' as const },
  container: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: t.radiusLg,
    borderWidth: 1,
    marginHorizontal: 12,
    marginTop: 12,
    padding: 12,
  },
  empty: { color: t.textMuted, fontSize: 12 },
  legend: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8, marginTop: 4 },
  legendDot: { borderRadius: 5, height: 10, marginRight: 4, width: 10 },
  legendItem: { alignItems: 'center' as const, flexDirection: 'row' as const },
  legendText: { color: t.text, fontSize: 11 },
  title: {
    color: t.textMuted,
    fontSize: 12,
    fontWeight: '700' as const,
    letterSpacing: 1,
    textTransform: 'uppercase' as const,
  },
});
